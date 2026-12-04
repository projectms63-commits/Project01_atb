const crypto = require('crypto');
const { prisma } = require('../config/postgres');
const { isMongoConnected } = require('../config/mongodb');
const ProductConfiguration = require('../models/ProductConfiguration');
const { CustomDesignRequest } = require('../models/CustomDesignRequest');
const { assertKarnatakaAddressOrThrow } = require('./shippingService');
const { calculateCartTotals } = require('./pricingService');
const { notifyOrderConfirmed, notifyPaymentResult } = require('./emailService');
const { AppError } = require('../middleware/errorHandler');
const logger = require('../utils/logger');

function generateOrderNumber() {
  const year = new Date().getFullYear();
  const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `ARC-${year}-${suffix}`;
}

function generateDemoTransactionId(method) {
  const prefix = method === 'UPI_SIMULATED' ? 'DEMO-UPI' : method === 'CARD_SIMULATED' ? 'DEMO-CRD' : 'DEMO-COD';
  return `${prefix}-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
}

/**
 * Process a simulated checkout payment + create authoritative PostgreSQL order.
 * Enforces idempotency, strict Karnataka shipping, server-side pricing, and safe inventory deduction.
 * Reconciles MongoDB design links cleanly without assuming cross-DB ACID transactions.
 */
async function executeSimulatedPaymentAndOrder({
  user,
  addressId,
  addressInput,
  paymentMethod,
  scenario = 'SUCCESS',
  idempotencyKey,
  couponCode = null,
  demoInput = {},
  customRequestId = null,
  notes = '',
}) {
  // 1. Idempotency check — duplicate payment submissions NEVER create duplicate orders
  const existingPayment = await prisma.payment.findUnique({
    where: { idempotencyKey },
    include: {
      order: {
        include: {
          items: true,
          payments: true,
          statusHistory: { orderBy: { createdAt: 'asc' } },
        },
      },
    },
  });

  if (existingPayment) {
    return {
      duplicate: true,
      payment: existingPayment,
      order: existingPayment.order,
    };
  }

  // 2. Resolve & strictly validate Karnataka delivery address on backend
  let resolvedAddress = null;
  if (addressId) {
    resolvedAddress = await prisma.address.findFirst({
      where: { id: addressId, userId: user.id },
    });
    if (!resolvedAddress) {
      throw new AppError('Selected address not found in your address book.', 404);
    }
  } else if (addressInput) {
    resolvedAddress = addressInput;
  } else {
    throw new AppError('A Karnataka delivery address is required to complete checkout.', 400);
  }

  // 3. Determine order source: either an approved CustomDesignRequest (MongoDB) OR the user's Cart (PostgreSQL)
  let orderItemsInput = [];
  let customRequestDoc = null;
  let cart = null;
  let subtotal = 0;
  let discountAmount = 0;
  let taxAmount = 0;
  let shippingFee = 0;
  let totalAmount = 0;
  let appliedCoupon = null;
  let shippingValidation = null;

  if (customRequestId) {
    if (!isMongoConnected()) {
      throw new AppError('Design document service is unavailable; cannot convert custom design right now.', 503);
    }
    customRequestDoc = await CustomDesignRequest.findOne({
      _id: customRequestId,
      userId: user.id,
    });
    if (!customRequestDoc) {
      throw new AppError('Custom design request not found.', 404);
    }
    if (!['CUSTOMER_APPROVED', 'PAYMENT_PENDING'].includes(customRequestDoc.status)) {
      throw new AppError(
        `Custom design request must be approved before payment (current status: ${customRequestDoc.status}).`,
        400
      );
    }
    if (!customRequestDoc.quotation || !customRequestDoc.quotation.totalAmount) {
      throw new AppError('No valid quotation found for this custom design request.', 400);
    }

    subtotal = customRequestDoc.quotation.unitPrice * customRequestDoc.quotation.quantity + (customRequestDoc.quotation.customizationFee || 0);
    shippingValidation = await assertKarnatakaAddressOrThrow(resolvedAddress, subtotal);
    shippingFee = customRequestDoc.quotation.estimatedShipping ?? shippingValidation.shippingFee;
    totalAmount = subtotal + shippingFee;

    orderItemsInput = [
      {
        productId: null,
        variantId: null,
        productNameSnapshot: `Custom Bangle Design (${customRequestDoc.requestCode})`,
        skuSnapshot: customRequestDoc.requestCode,
        imageSnapshot: customRequestDoc.referenceImages?.[0] || '/images/categories/custom-designs.jpg',
        size: customRequestDoc.bangleSize,
        quantity: customRequestDoc.quantity || 1,
        unitPrice: customRequestDoc.quotation.unitPrice,
        extraPrice: customRequestDoc.quotation.customizationFee || 0,
        lineTotal: subtotal,
        productType: 'CUSTOMISED',
        customConfigMongoId: String(customRequestDoc._id),
        customizationSnapshot: {
          requestCode: customRequestDoc.requestCode,
          preferredColors: customRequestDoc.preferredColors,
          stonePreferences: customRequestDoc.stonePreferences,
          beadPreferences: customRequestDoc.beadPreferences,
          designDescription: customRequestDoc.designDescription,
        },
      },
    ];
  } else {
    cart = await prisma.cart.findUnique({
      where: { userId: user.id },
      include: {
        coupon: true,
        items: {
          include: {
            product: {
              include: { inventory: true },
            },
            variant: true,
          },
        },
      },
    });

    if (!cart || cart.items.length === 0) {
      throw new AppError('Your shopping cart is empty.', 400);
    }

    // Preliminary subtotal for shipping threshold calculation
    const preTotals = await calculateCartTotals(cart.items, {
      couponCode: couponCode || cart.coupon?.code || null,
      shippingFee: 0,
    });
    shippingValidation = await assertKarnatakaAddressOrThrow(resolvedAddress, preTotals.subtotal);
    const finalTotals = await calculateCartTotals(cart.items, {
      couponCode: couponCode || cart.coupon?.code || null,
      shippingFee: shippingValidation.shippingFee,
    });

    subtotal = finalTotals.subtotal;
    discountAmount = finalTotals.discountAmount;
    shippingFee = finalTotals.shippingFee;
    taxAmount = finalTotals.taxAmount;
    totalAmount = finalTotals.totalAmount;
    appliedCoupon = finalTotals.appliedCoupon;

    orderItemsInput = finalTotals.items.map((item) => ({
      productId: item.productId,
      variantId: item.variantId || null,
      productNameSnapshot: item.product.name,
      skuSnapshot: item.variant?.sku || item.product.sku,
      imageSnapshot: item.product.images?.[0] || null,
      size: item.size,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      extraPrice: item.extraPrice,
      lineTotal: item.lineTotal,
      productType: item.product.productType,
      customConfigMongoId: item.customConfigMongoId || null,
      customizationSnapshot: item.customizationSummary || null,
    }));
  }

  const transactionId = generateDemoTransactionId(paymentMethod);
  const effectiveScenario = paymentMethod === 'COD' ? 'SUCCESS' : scenario;

  // 4. Handle simulated FAILURE or CANCELLED scenarios cleanly (record failed payment, do NOT create order or deduct stock)
  if (effectiveScenario === 'FAILURE' || effectiveScenario === 'CANCELLED') {
    const failedPayment = await prisma.payment.create({
      data: {
        idempotencyKey,
        transactionId,
        userId: user.id,
        method: paymentMethod,
        scenario: effectiveScenario,
        status: effectiveScenario === 'FAILURE' ? 'FAILED' : 'CANCELLED',
        amount: totalAmount,
        currency: 'INR',
        metadata: {
          simulated: true,
          demoLabel: demoInput?.upiId || demoInput?.demoCardLabel || 'Demo Scenario',
          reason:
            effectiveScenario === 'FAILURE'
              ? 'Simulated payment decline by test scenario.'
              : 'Payment cancelled by customer in demo gateway.',
        },
      },
    });

    notifyPaymentResult(user, failedPayment, null).catch((err) =>
      logger.warn('Failed payment notification error', { message: err.message })
    );
    return {
      duplicate: false,
      payment: failedPayment,
      order: null,
    };
  }

  // 5. Authoritative PostgreSQL transaction: validate stock, deduct inventory, create Order, OrderItems, InventoryMovements, Payment, clear Cart
  const orderNumber = generateOrderNumber();

  const { order, payment } = await prisma.$transaction(async (tx) => {
    // Stock validation & atomic deduction for catalog items
    const inventoryUpdates = [];
    for (const item of orderItemsInput) {
      if (!item.productId) continue;
      const product = await tx.product.findUnique({
        where: { id: item.productId },
        include: { inventory: true },
      });
      if (!product || !product.isActive) {
        throw new AppError(`Product "${item.productNameSnapshot}" is no longer available.`, 400);
      }

      const mainInv = product.inventory.find((i) => !i.variantId) || product.inventory[0];
      // Ready-made products strictly require sufficient available stock
      if (product.productType === 'READY_MADE') {
        if (!mainInv || mainInv.stockQuantity < item.quantity) {
          throw new AppError(
            `Insufficient stock for "${product.name}". Only ${mainInv?.stockQuantity || 0} left.`,
            400
          );
        }
      }
      if (mainInv && mainInv.stockQuantity >= item.quantity) {
        inventoryUpdates.push({
          inventoryId: mainInv.id,
          productId: product.id,
          prevQty: mainInv.stockQuantity,
          qty: item.quantity,
        });
      }
    }

    const hasCustomItems =
      Boolean(customRequestDoc) ||
      orderItemsInput.some((i) => i.productType !== 'READY_MADE' || Boolean(i.customConfigMongoId));

    const initialStatus = customRequestDoc ? 'IN_PRODUCTION' : 'CONFIRMED';

    const initialHistory = [
      {
        previousStatus: null,
        newStatus: 'ORDER_PLACED',
        remarks: 'Order placed via ARCHITHA checkout.',
        updatedBy: user.name,
        updatedByRole: 'CUSTOMER',
      },
      {
        previousStatus: 'ORDER_PLACED',
        newStatus: 'CONFIRMED',
        remarks:
          paymentMethod === 'COD'
            ? 'Cash on Delivery order confirmed. Payment remains pending until Karnataka doorstep delivery.'
            : `ARCHITHA Demo Payment confirmed (${transactionId}).`,
        updatedBy: 'System',
        updatedByRole: 'SYSTEM',
      },
    ];
    if (customRequestDoc) {
      initialHistory.push({
        previousStatus: 'CONFIRMED',
        newStatus: 'IN_PRODUCTION',
        remarks: `Linked bespoke design request ${customRequestDoc.requestCode} queued for Bengaluru studio crafting.`,
        updatedBy: 'System',
        updatedByRole: 'SYSTEM',
      });
    }

    const addressSnapshot = {
      fullName: resolvedAddress.fullName,
      phone: resolvedAddress.phone,
      houseFlat: resolvedAddress.houseFlat,
      street: resolvedAddress.street,
      area: resolvedAddress.area,
      landmark: resolvedAddress.landmark || '',
      city: resolvedAddress.city,
      district: resolvedAddress.district,
      state: 'Karnataka',
      country: 'India',
      pincode: resolvedAddress.pincode,
      addressType: resolvedAddress.addressType || 'HOME',
    };

    const createdOrder = await tx.order.create({
      data: {
        orderNumber,
        userId: user.id,
        addressId: resolvedAddress.id || null,
        addressSnapshot,
        subtotal,
        discountAmount,
        shippingFee,
        taxAmount,
        totalAmount,
        couponCode: appliedCoupon?.code || null,
        status: initialStatus,
        paymentStatus: paymentMethod === 'COD' ? 'PENDING' : 'PAID',
        paymentMethod,
        customRequestMongoId: customRequestDoc ? String(customRequestDoc._id) : null,
        hasCustomItems,
        estimatedDelivery: shippingValidation?.estimatedDeliveryText || '3–5 business days within Karnataka',
        notes: notes || null,
        items: {
          create: orderItemsInput,
        },
        statusHistory: {
          create: initialHistory,
        },
      },
      include: {
        items: true,
        statusHistory: { orderBy: { createdAt: 'asc' } },
      },
    });

    // Deduct stock and record immutable audit trail in InventoryMovement
    for (const upd of inventoryUpdates) {
      const newQty = upd.prevQty - upd.qty;
      await tx.inventory.update({
        where: { id: upd.inventoryId },
        data: { stockQuantity: newQty },
      });
      await tx.inventoryMovement.create({
        data: {
          inventoryId: upd.inventoryId,
          productId: upd.productId,
          orderId: createdOrder.id,
          type: 'SALE',
          quantityChange: -upd.qty,
          previousQuantity: upd.prevQty,
          newQuantity: newQty,
          reason: `Order ${orderNumber}`,
          performedById: user.id,
        },
      });
    }

    // Increment coupon usage count if applied
    if (appliedCoupon) {
      await tx.coupon.update({
        where: { id: appliedCoupon.id },
        data: { usedCount: { increment: 1 } },
      });
    }

    // Record simulated Payment in PostgreSQL
    const createdPayment = await tx.payment.create({
      data: {
        orderId: createdOrder.id,
        idempotencyKey,
        transactionId,
        userId: user.id,
        method: paymentMethod,
        scenario: effectiveScenario,
        status: paymentMethod === 'COD' ? 'PENDING' : 'PAID',
        amount: totalAmount,
        currency: 'INR',
        metadata: {
          simulated: true,
          demoLabel:
            demoInput?.upiId ||
            demoInput?.demoCardLabel ||
            (paymentMethod === 'COD' ? 'Cash on Delivery (Karnataka)' : 'Demo Payment'),
          disclaimer: 'Simulated payment gateway — no real financial transaction occurred.',
        },
      },
    });

    // Clear customer cart if checkout came from cart
    if (cart) {
      await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
      await tx.cart.update({ where: { id: cart.id }, data: { couponId: null } });
    }

    return { order: createdOrder, payment: createdPayment };
  });

  // 6. Cross-DB Reconciliation (MongoDB update AFTER authoritative PostgreSQL commit)
  if (isMongoConnected()) {
    try {
      const mongoConfigIds = order.items
        .map((i) => i.customConfigMongoId)
        .filter(Boolean);
      if (mongoConfigIds.length > 0 && !customRequestDoc) {
        await ProductConfiguration.updateMany(
          { _id: { $in: mongoConfigIds } },
          { $set: { linkedOrderId: order.id } }
        );
      }
      if (customRequestDoc) {
        customRequestDoc.linkedOrderId = order.id;
        customRequestDoc.linkedOrderNumber = order.orderNumber;
        customRequestDoc.status = 'IN_PRODUCTION';
        customRequestDoc.statusHistory.push({
          status: 'IN_PRODUCTION',
          note: `Payment recorded (${payment.transactionId}) and linked to order ${order.orderNumber}.`,
          updatedBy: user.name,
          updatedByRole: 'CUSTOMER',
        });
        await customRequestDoc.save();
      }
    } catch (mongoErr) {
      // Never roll back committed PG order; log clearly for asynchronous reconciliation
      logger.error('Cross-DB reconciliation warning: PostgreSQL order committed, MongoDB link update failed', {
        orderId: order.id,
        orderNumber: order.orderNumber,
        error: mongoErr.message,
      });
    }
  }

  // 7. Send confirmation notifications & emails asynchronously (NEVER block order creation on email errors)
  notifyOrderConfirmed(user, order, order.items).catch((err) =>
    logger.warn('Order confirmation email/notification warning', { message: err.message })
  );
  notifyPaymentResult(user, payment, order.orderNumber).catch((err) =>
    logger.warn('Payment result email/notification warning', { message: err.message })
  );

  return {
    duplicate: false,
    payment,
    order,
  };
}

module.exports = {
  executeSimulatedPaymentAndOrder,
  generateOrderNumber,
  generateDemoTransactionId,
};
