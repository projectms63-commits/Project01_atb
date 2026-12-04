const crypto = require('crypto');
const { prisma } = require('../config/postgres');
const { isMongoConnected } = require('../config/mongodb');
const ProductConfiguration = require('../models/ProductConfiguration');
const { AppError, asyncHandler } = require('../middleware/errorHandler');
const { addToCartSchema, updateCartItemSchema } = require('../validators/schemas');
const {
  calculateCustomizationExtraPrice,
  calculateCartTotals,
  evaluateCoupon,
} = require('../services/pricingService');

async function getOrCreateCart(userId) {
  let cart = await prisma.cart.findUnique({
    where: { userId },
    include: {
      coupon: true,
      items: {
        include: {
          product: {
            include: {
              category: { select: { id: true, name: true, slug: true } },
              inventory: true,
            },
          },
          variant: true,
        },
        orderBy: { createdAt: 'desc' },
      },
    },
  });

  if (!cart) {
    cart = await prisma.cart.create({
      data: { userId },
      include: {
        coupon: true,
        items: {
          include: {
            product: { include: { category: true, inventory: true } },
            variant: true,
          },
        },
      },
    });
  }
  return cart;
}

const getCart = asyncHandler(async (req, res) => {
  const cart = await getOrCreateCart(req.user.id);
  let totals;
  try {
    totals = await calculateCartTotals(cart.items, {
      couponCode: cart.coupon?.code || null,
      shippingFee: 0,
    });
  } catch {
    // If attached coupon expired or no longer meets minimum, detach cleanly
    await prisma.cart.update({ where: { id: cart.id }, data: { couponId: null } });
    totals = await calculateCartTotals(cart.items, { shippingFee: 0 });
  }

  res.json({
    success: true,
    cart: {
      id: cart.id,
      coupon: totals.appliedCoupon,
      items: totals.items,
      subtotal: totals.subtotal,
      discountAmount: totals.discountAmount,
      taxAmount: totals.taxAmount,
      taxRatePercent: totals.taxRatePercent,
      estimatedTotalBeforeShipping: totals.totalAmount,
      itemCount: totals.items.reduce((sum, i) => sum + i.quantity, 0),
    },
  });
});

const addToCart = asyncHandler(async (req, res) => {
  const data = addToCartSchema.parse(req.body);
  const product = await prisma.product.findUnique({
    where: { id: data.productId },
    include: { inventory: true },
  });

  if (!product || !product.isActive) {
    throw new AppError('Product not found or currently unavailable.', 404);
  }

  const mainInv = product.inventory.find((i) => !i.variantId) || product.inventory[0];
  if (product.productType === 'READY_MADE' && (!mainInv || mainInv.stockQuantity < data.quantity)) {
    throw new AppError(
      `Only ${mainInv?.stockQuantity || 0} unit(s) currently available in stock.`,
      400
    );
  }

  const cart = await getOrCreateCart(req.user.id);

  let customConfigMongoId = null;
  let customizationSummary = null;
  let extraPrice = 0;

  if (data.customization) {
    extraPrice = calculateCustomizationExtraPrice(data.customization);
    customizationSummary = {
      threadColors: data.customization.threadColors,
      bangleSize: data.customization.bangleSize,
      customMeasurementMm: data.customization.customMeasurementMm || null,
      stoneSelection: data.customization.stoneSelection,
      beadSelection: data.customization.beadSelection,
      decorativeElements: data.customization.decorativeElements,
      designPattern: data.customization.designPattern,
      bangleCount: data.customization.bangleCount,
      preferredCombination: data.customization.preferredCombination,
      personalizedInstructions: data.customization.personalizedInstructions,
      referenceImageUrl: data.customization.referenceImageUrl,
    };

    if (isMongoConnected()) {
      const cfg = await ProductConfiguration.create({
        configCode: `CFG-${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
        userId: req.user.id,
        productId: product.id,
        productSku: product.sku,
        ...data.customization,
        estimatedExtraPrice: extraPrice,
      });
      customConfigMongoId = String(cfg._id);
    }
  }

  // Merge non-customized matching cart items; keep customized items distinct
  const existingItem = !data.customization
    ? cart.items.find(
        (i) =>
          i.productId === data.productId &&
          i.size === data.size &&
          !i.customConfigMongoId &&
          !i.customizationSummary
      )
    : null;

  if (existingItem) {
    const newQty = Math.min(20, existingItem.quantity + data.quantity);
    if (product.productType === 'READY_MADE' && mainInv && newQty > mainInv.stockQuantity) {
      throw new AppError(`Maximum available stock (${mainInv.stockQuantity}) reached.`, 400);
    }
    await prisma.cartItem.update({
      where: { id: existingItem.id },
      data: { quantity: newQty },
    });
  } else {
    await prisma.cartItem.create({
      data: {
        cartId: cart.id,
        productId: product.id,
        variantId: data.variantId || null,
        size: data.customization?.bangleSize || data.size,
        quantity: data.quantity,
        customConfigMongoId,
        customizationSummary,
        extraPrice,
      },
    });
  }

  const updatedCart = await getOrCreateCart(req.user.id);
  const totals = await calculateCartTotals(updatedCart.items, {
    couponCode: updatedCart.coupon?.code || null,
  });

  res.status(201).json({
    success: true,
    message: `${product.name} added to your bag.`,
    cart: {
      id: updatedCart.id,
      coupon: totals.appliedCoupon,
      items: totals.items,
      subtotal: totals.subtotal,
      discountAmount: totals.discountAmount,
      taxAmount: totals.taxAmount,
      estimatedTotalBeforeShipping: totals.totalAmount,
      itemCount: totals.items.reduce((sum, i) => sum + i.quantity, 0),
    },
  });
});

const updateCartItem = asyncHandler(async (req, res) => {
  const data = updateCartItemSchema.parse(req.body);
  const cart = await getOrCreateCart(req.user.id);
  const item = cart.items.find((i) => i.id === req.params.id);
  if (!item) throw new AppError('Cart item not found.', 404);

  if (data.quantity && item.product.productType === 'READY_MADE') {
    const mainInv = item.product.inventory.find((i) => !i.variantId) || item.product.inventory[0];
    if (mainInv && data.quantity > mainInv.stockQuantity) {
      throw new AppError(`Only ${mainInv.stockQuantity} unit(s) available in stock.`, 400);
    }
  }

  await prisma.cartItem.update({
    where: { id: item.id },
    data: {
      ...(data.quantity !== undefined ? { quantity: data.quantity } : {}),
      ...(data.size !== undefined ? { size: data.size } : {}),
    },
  });

  return getCart(req, res);
});

const removeCartItem = asyncHandler(async (req, res) => {
  const cart = await getOrCreateCart(req.user.id);
  const item = cart.items.find((i) => i.id === req.params.id);
  if (!item) throw new AppError('Cart item not found.', 404);

  await prisma.cartItem.delete({ where: { id: item.id } });
  return getCart(req, res);
});

const applyCoupon = asyncHandler(async (req, res) => {
  const code = String(req.body.code || '').trim().toUpperCase();
  if (!code) throw new AppError('Please enter a coupon code.', 400);

  const cart = await getOrCreateCart(req.user.id);
  const preTotals = await calculateCartTotals(cart.items);
  const { coupon, discountAmount } = await evaluateCoupon(code, preTotals.subtotal);

  await prisma.cart.update({
    where: { id: cart.id },
    data: { couponId: coupon.id },
  });

  res.json({
    success: true,
    message: `Coupon "${coupon.code}" applied! You save ₹${discountAmount}.`,
    coupon,
    discountAmount,
  });
});

const removeCoupon = asyncHandler(async (req, res) => {
  const cart = await getOrCreateCart(req.user.id);
  await prisma.cart.update({ where: { id: cart.id }, data: { couponId: null } });
  res.json({ success: true, message: 'Coupon removed.' });
});

// ================= WISHLIST =================

const getWishlist = asyncHandler(async (req, res) => {
  const items = await prisma.wishlist.findMany({
    where: { userId: req.user.id },
    include: {
      product: {
        include: {
          category: { select: { id: true, name: true, slug: true } },
          inventory: true,
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  });
  res.json({
    success: true,
    wishlist: items.map((w) => ({
      id: w.id,
      productId: w.productId,
      createdAt: w.createdAt,
      product: {
        ...w.product,
        stockQuantity: w.product.inventory.reduce((s, inv) => s + inv.stockQuantity, 0),
      },
    })),
  });
});

const addToWishlist = asyncHandler(async (req, res) => {
  const productId = req.params.productId || req.body.productId;
  const product = await prisma.product.findUnique({ where: { id: productId } });
  if (!product) throw new AppError('Product not found.', 404);

  await prisma.wishlist.upsert({
    where: { userId_productId: { userId: req.user.id, productId } },
    update: {},
    create: { userId: req.user.id, productId },
  });

  res.status(201).json({ success: true, message: `${product.name} saved to your wishlist.` });
});

const removeFromWishlist = asyncHandler(async (req, res) => {
  const productId = req.params.productId;
  await prisma.wishlist.deleteMany({
    where: { userId: req.user.id, productId },
  });
  res.json({ success: true, message: 'Removed from wishlist.' });
});

module.exports = {
  getCart,
  addToCart,
  updateCartItem,
  removeCartItem,
  applyCoupon,
  removeCoupon,
  getWishlist,
  addToWishlist,
  removeFromWishlist,
};
