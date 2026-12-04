const crypto = require('crypto');
const { prisma } = require('../config/postgres');
const { AppError, asyncHandler } = require('../middleware/errorHandler');
const { simulatePaymentSchema } = require('../validators/schemas');
const { executeSimulatedPaymentAndOrder } = require('../services/orderService');
const { notifyOrderStatusUpdated } = require('../services/emailService');

const ALL_ORDER_STATUSES = [
  'PENDING',
  'ORDER_PLACED',
  'CONFIRMED',
  'PROCESSING',
  'IN_PRODUCTION',
  'QUALITY_CHECK',
  'PACKED',
  'SHIPPED',
  'DISPATCHED',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
  'CANCELLED',
  'RETURN_REQUESTED',
  'RETURNED',
  'REFUNDED',
];

// POST /api/payments/simulate
const simulatePayment = asyncHandler(async (req, res) => {
  const data = simulatePaymentSchema.parse(req.body);

  const result = await executeSimulatedPaymentAndOrder({
    user: req.user,
    addressId: data.addressId,
    addressInput: data.address,
    paymentMethod: data.paymentMethod,
    scenario: data.scenario,
    idempotencyKey: data.idempotencyKey,
    couponCode: data.couponCode,
    demoInput: data.demoInput,
    customRequestId: data.customRequestId,
    notes: data.notes,
  });

  if (result.payment.status === 'FAILED' || result.payment.status === 'CANCELLED') {
    return res.status(200).json({
      success: false,
      message:
        result.payment.status === 'FAILED'
          ? 'ARCHITHA Demo Payment failed (simulated scenario). No order was created and no inventory was deducted.'
          : 'ARCHITHA Demo Payment was cancelled. Your cart remains intact so you may retry safely.',
      duplicate: result.duplicate,
      payment: result.payment,
      order: null,
    });
  }

  res.status(result.duplicate ? 200 : 201).json({
    success: true,
    message: result.duplicate
      ? 'Payment already processed — returning existing confirmed order.'
      : `Your order ${result.order.orderNumber} has been placed successfully!`,
    duplicate: result.duplicate,
    payment: result.payment,
    order: result.order,
  });
});

// POST /api/orders
const createOrder = asyncHandler(async (req, res) => {
  const payload = {
    ...req.body,
    idempotencyKey: req.body.idempotencyKey || `ORD-${crypto.randomUUID()}`,
    paymentMethod: req.body.paymentMethod || 'COD',
    scenario: req.body.scenario || 'SUCCESS',
  };
  req.body = payload;
  return simulatePayment(req, res);
});

// GET /api/payments/my-payments
const getMyPayments = asyncHandler(async (req, res) => {
  const payments = await prisma.payment.findMany({
    where: { userId: req.user.id },
    include: {
      order: { select: { id: true, orderNumber: true, status: true, totalAmount: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
  res.json({ success: true, payments });
});

// GET /api/payments/:id
const getPaymentById = asyncHandler(async (req, res) => {
  const payment = await prisma.payment.findUnique({
    where: { id: req.params.id },
    include: { order: { select: { id: true, orderNumber: true, status: true, totalAmount: true } } },
  });
  if (!payment) throw new AppError('Payment record not found.', 404);
  if (payment.userId !== req.user.id && req.user.role !== 'ADMIN') {
    throw new AppError('Forbidden: you may only access your own payment records.', 403);
  }
  res.json({ success: true, payment });
});

// GET /api/orders/my-orders
const getMyOrders = asyncHandler(async (req, res) => {
  const orders = await prisma.order.findMany({
    where: { userId: req.user.id },
    include: {
      items: true,
      payments: { orderBy: { createdAt: 'desc' } },
      statusHistory: { orderBy: { createdAt: 'asc' } },
    },
    orderBy: { createdAt: 'desc' },
  });
  res.json({ success: true, orders });
});

// GET /api/orders/:id (accepts UUID or Order Number; strictly owner or ADMIN)
const getOrderById = asyncHandler(async (req, res) => {
  const param = String(req.params.id || '').trim();
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(param);

  const order = await prisma.order.findFirst({
    where: isUuid
      ? { id: param }
      : { orderNumber: { equals: param, mode: 'insensitive' } },
    include: {
      user: { select: { id: true, name: true, email: true, phone: true } },
      items: true,
      payments: { orderBy: { createdAt: 'desc' } },
      statusHistory: { orderBy: { createdAt: 'asc' } },
    },
  });

  if (!order) throw new AppError('Order not found. Please check your order number.', 404);
  if (order.userId !== req.user.id && req.user.role !== 'ADMIN') {
    throw new AppError('Forbidden: you do not have permission to view this order.', 403);
  }

  res.json({ success: true, order });
});

// PATCH /api/orders/:id/cancel
const cancelMyOrder = asyncHandler(async (req, res) => {
  const order = await prisma.order.findFirst({
    where: { id: req.params.id, userId: req.user.id },
    include: { items: true },
  });
  if (!order) throw new AppError('Order not found.', 404);
  if (!['PENDING', 'ORDER_PLACED', 'CONFIRMED'].includes(order.status)) {
    throw new AppError(
      `Order cannot be cancelled once it is ${order.status.replace(/_/g, ' ')}.`,
      400
    );
  }

  const updated = await prisma.$transaction(async (tx) => {
    const o = await tx.order.update({
      where: { id: order.id },
      data: {
        status: 'CANCELLED',
        paymentStatus: order.paymentStatus === 'PAID' ? 'REFUNDED' : 'CANCELLED',
        statusHistory: {
          create: {
            previousStatus: order.status,
            newStatus: 'CANCELLED',
            remarks: req.body.reason || 'Cancelled by customer.',
            updatedBy: req.user.name,
            updatedByRole: 'CUSTOMER',
          },
        },
      },
      include: {
        items: true,
        statusHistory: { orderBy: { createdAt: 'asc' } },
      },
    });

    for (const item of order.items) {
      if (!item.productId) continue;
      const inv = await tx.inventory.findFirst({
        where: { productId: item.productId, variantId: null },
      });
      if (inv) {
        const newQty = inv.stockQuantity + item.quantity;
        await tx.inventory.update({ where: { id: inv.id }, data: { stockQuantity: newQty } });
        await tx.inventoryMovement.create({
          data: {
            inventoryId: inv.id,
            productId: item.productId,
            orderId: order.id,
            type: 'RETURN',
            quantityChange: item.quantity,
            previousQuantity: inv.stockQuantity,
            newQuantity: newQty,
            reason: `Customer cancelled order ${order.orderNumber}`,
            performedById: req.user.id,
          },
        });
      }
    }
    return o;
  });

  res.json({ success: true, message: 'Order cancelled successfully.', order: updated });
});

// ================= ADMIN ORDER & PAYMENT MANAGEMENT =================

const getAdminOrders = asyncHandler(async (req, res) => {
  const { status, paymentStatus, search, startDate, endDate, page = 1, limit = 25 } = req.query;
  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 25));
  const where = {};

  if (status) where.status = String(status);
  if (paymentStatus) where.paymentStatus = String(paymentStatus);
  if (startDate || endDate) {
    where.createdAt = {};
    if (startDate) where.createdAt.gte = new Date(startDate);
    if (endDate) {
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
      where.createdAt.lte = end;
    }
  }
  if (search) {
    const q = String(search).trim();
    where.OR = [
      { orderNumber: { contains: q, mode: 'insensitive' } },
      { trackingNumber: { contains: q, mode: 'insensitive' } },
      { user: { name: { contains: q, mode: 'insensitive' } } },
      { user: { email: { contains: q, mode: 'insensitive' } } },
    ];
  }

  const [total, orders] = await Promise.all([
    prisma.order.count({ where }),
    prisma.order.findMany({
      where,
      include: {
        user: { select: { id: true, name: true, email: true, phone: true } },
        items: true,
        payments: { orderBy: { createdAt: 'desc' } },
        statusHistory: { orderBy: { createdAt: 'asc' } },
      },
      orderBy: { createdAt: 'desc' },
      skip: (pageNum - 1) * limitNum,
      take: limitNum,
    }),
  ]);

  res.json({
    success: true,
    orders,
    statuses: ALL_ORDER_STATUSES,
    pagination: { total, page: pageNum, limit: limitNum, totalPages: Math.ceil(total / limitNum) },
  });
});

const updateAdminOrderStatus = asyncHandler(async (req, res) => {
  const {
    status,
    paymentStatus,
    dispatchCourier,
    trackingNumber,
    estimatedDelivery,
    notes,
    remarks,
  } = req.body;

  const existing = await prisma.order.findUnique({
    where: { id: req.params.id },
    include: { user: true, items: true },
  });
  if (!existing) throw new AppError('Order not found.', 404);

  if (status && !ALL_ORDER_STATUSES.includes(status)) {
    throw new AppError(`Invalid order status "${status}".`, 400);
  }

  const nextStatus = status || existing.status;
  const statusChanged = Boolean(status && status !== existing.status);
  const trackingRemarks =
    remarks ||
    (trackingNumber && trackingNumber !== existing.trackingNumber
      ? `Shipped via ${dispatchCourier || existing.dispatchCourier || 'Karnataka Courier'} (Ref: ${trackingNumber})`
      : statusChanged
      ? `Status updated from ${existing.status.replace(/_/g, ' ')} to ${nextStatus.replace(/_/g, ' ')}.`
      : null);

  const updated = await prisma.$transaction(async (tx) => {
    const o = await tx.order.update({
      where: { id: existing.id },
      data: {
        ...(status ? { status } : {}),
        ...(paymentStatus ? { paymentStatus } : {}),
        ...(dispatchCourier !== undefined ? { dispatchCourier } : {}),
        ...(trackingNumber !== undefined ? { trackingNumber } : {}),
        ...(estimatedDelivery !== undefined ? { estimatedDelivery } : {}),
        ...(notes !== undefined ? { notes } : {}),
        ...(statusChanged || remarks
          ? {
              statusHistory: {
                create: {
                  previousStatus: existing.status,
                  newStatus: nextStatus,
                  remarks: trackingRemarks || 'Order details updated by studio admin.',
                  updatedBy: req.user.name,
                  updatedByRole: 'ADMIN',
                },
              },
            }
          : {}),
      },
      include: {
        user: { select: { id: true, name: true, email: true, phone: true } },
        items: true,
        payments: { orderBy: { createdAt: 'desc' } },
        statusHistory: { orderBy: { createdAt: 'asc' } },
      },
    });

    if (status === 'CANCELLED' && existing.status !== 'CANCELLED') {
      for (const item of existing.items) {
        if (!item.productId) continue;
        const inv = await tx.inventory.findFirst({
          where: { productId: item.productId, variantId: null },
        });
        if (inv) {
          const newQty = inv.stockQuantity + item.quantity;
          await tx.inventory.update({ where: { id: inv.id }, data: { stockQuantity: newQty } });
          await tx.inventoryMovement.create({
            data: {
              inventoryId: inv.id,
              productId: item.productId,
              orderId: existing.id,
              type: 'RETURN',
              quantityChange: item.quantity,
              previousQuantity: inv.stockQuantity,
              newQuantity: newQty,
              reason: `Admin cancelled order ${existing.orderNumber}`,
              performedById: req.user.id,
            },
          });
        }
      }
    }

    return o;
  });

  if (statusChanged || remarks) {
    notifyOrderStatusUpdated(existing.user, updated, trackingRemarks || '').catch(() => {});
  }

  res.json({ success: true, message: 'Order status and timeline updated.', order: updated });
});

const getAdminPayments = asyncHandler(async (req, res) => {
  const payments = await prisma.payment.findMany({
    include: {
      user: { select: { id: true, name: true, email: true } },
      order: { select: { id: true, orderNumber: true, status: true } },
    },
    orderBy: { createdAt: 'desc' },
    take: 100,
  });
  res.json({ success: true, payments });
});

module.exports = {
  ALL_ORDER_STATUSES,
  simulatePayment,
  createOrder,
  getMyPayments,
  getPaymentById,
  getMyOrders,
  getOrderById,
  cancelMyOrder,
  getAdminOrders,
  updateAdminOrderStatus,
  getAdminPayments,
};
