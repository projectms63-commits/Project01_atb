const { prisma } = require('../config/postgres');
const { isMongoConnected } = require('../config/mongodb');
const { CustomDesignRequest } = require('../models/CustomDesignRequest');
const { AppError, asyncHandler } = require('../middleware/errorHandler');

// GET /api/admin/dashboard
const getAdminDashboard = asyncHandler(async (req, res) => {
  const [
    orders,
    totalCustomers,
    totalProducts,
    inventories,
    recentOrders,
  ] = await Promise.all([
    prisma.order.findMany({
      select: { id: true, totalAmount: true, status: true, paymentStatus: true, createdAt: true },
    }),
    prisma.user.count({ where: { role: 'CUSTOMER' } }),
    prisma.product.count(),
    prisma.inventory.findMany({
      include: { product: { select: { id: true, name: true, sku: true, productType: true } } },
    }),
    prisma.order.findMany({
      take: 8,
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { name: true, email: true } },
        items: { select: { productNameSnapshot: true, quantity: true } },
      },
    }),
  ]);

  const nonCancelled = orders.filter((o) => o.status !== 'CANCELLED');
  const totalRevenue = nonCancelled.reduce((sum, o) => sum + o.totalAmount, 0);
  const totalOrders = orders.length;
  const pendingOrders = orders.filter((o) =>
    ['PENDING', 'CONFIRMED', 'PROCESSING', 'IN_PRODUCTION'].includes(o.status)
  ).length;
  const completedOrders = orders.filter((o) => o.status === 'DELIVERED').length;

  const lowStockProducts = inventories.filter(
    (inv) => inv.product?.productType === 'READY_MADE' && inv.stockQuantity <= inv.lowStockThreshold
  );

  let customRequestsTotal = 0;
  let customRequestsPending = 0;
  if (isMongoConnected()) {
    try {
      [customRequestsTotal, customRequestsPending] = await Promise.all([
        CustomDesignRequest.countDocuments(),
        CustomDesignRequest.countDocuments({
          status: { $in: ['SUBMITTED', 'UNDER_REVIEW', 'QUOTATION_PREPARED', 'QUOTATION_SENT'] },
        }),
      ]);
    } catch {
      // Degrade gracefully
    }
  }

  res.json({
    success: true,
    metrics: {
      totalRevenue,
      totalOrders,
      totalCustomers,
      totalProducts,
      pendingOrders,
      completedOrders,
      customDesignRequests: customRequestsTotal,
      pendingCustomRequests: customRequestsPending,
      lowStockCount: lowStockProducts.length,
    },
    lowStockProducts: lowStockProducts.slice(0, 10),
    recentOrders,
  });
});

// GET /api/admin/analytics
const getAdminAnalytics = asyncHandler(async (req, res) => {
  const [orders, orderItems, categories] = await Promise.all([
    prisma.order.findMany({
      select: { id: true, totalAmount: true, status: true, createdAt: true },
      orderBy: { createdAt: 'asc' },
    }),
    prisma.orderItem.findMany({
      where: { order: { status: { not: 'CANCELLED' } } },
      include: {
        product: { select: { id: true, name: true, categoryId: true } },
      },
    }),
    prisma.category.findMany({ select: { id: true, name: true } }),
  ]);

  // Monthly revenue (last 6 months)
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const monthlyMap = new Map();
  const now = new Date();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    monthlyMap.set(key, { month: `${monthNames[d.getMonth()]} ${String(d.getFullYear()).slice(2)}`, revenue: 0, orders: 0 });
  }

  for (const o of orders) {
    const d = new Date(o.createdAt);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    if (monthlyMap.has(key)) {
      const entry = monthlyMap.get(key);
      entry.orders += 1;
      if (o.status !== 'CANCELLED') entry.revenue += o.totalAmount;
    }
  }

  // Daily orders (last 14 days)
  const dailyMap = new Map();
  for (let i = 13; i >= 0; i--) {
    const d = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
    const key = d.toISOString().slice(0, 10);
    dailyMap.set(key, {
      date: `${d.getDate()} ${monthNames[d.getMonth()]}`,
      orders: 0,
      revenue: 0,
    });
  }
  for (const o of orders) {
    const key = new Date(o.createdAt).toISOString().slice(0, 10);
    if (dailyMap.has(key)) {
      const entry = dailyMap.get(key);
      entry.orders += 1;
      if (o.status !== 'CANCELLED') entry.revenue += o.totalAmount;
    }
  }

  // Category-wise sales
  const catNameById = new Map(categories.map((c) => [c.id, c.name]));
  const catSalesMap = new Map(categories.map((c) => [c.name, { category: c.name, revenue: 0, units: 0 }]));
  for (const item of orderItems) {
    const catName = item.product?.categoryId
      ? catNameById.get(item.product.categoryId) || 'Custom Designs'
      : 'Custom Designs';
    if (!catSalesMap.has(catName)) {
      catSalesMap.set(catName, { category: catName, revenue: 0, units: 0 });
    }
    const entry = catSalesMap.get(catName);
    entry.revenue += item.lineTotal;
    entry.units += item.quantity;
  }

  // Best-selling products
  const productSalesMap = new Map();
  for (const item of orderItems) {
    const key = item.productNameSnapshot;
    if (!productSalesMap.has(key)) {
      productSalesMap.set(key, { name: key, units: 0, revenue: 0 });
    }
    const entry = productSalesMap.get(key);
    entry.units += item.quantity;
    entry.revenue += item.lineTotal;
  }
  const bestSellingProducts = Array.from(productSalesMap.values())
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 8);

  // Order status distribution
  const statusMap = new Map();
  for (const o of orders) {
    statusMap.set(o.status, (statusMap.get(o.status) || 0) + 1);
  }
  const orderStatusDistribution = Array.from(statusMap.entries()).map(([status, count]) => ({
    status: status.replace(/_/g, ' '),
    rawStatus: status,
    count,
  }));

  res.json({
    success: true,
    analytics: {
      monthlyRevenue: Array.from(monthlyMap.values()),
      dailyOrders: Array.from(dailyMap.values()),
      categorySales: Array.from(catSalesMap.values()),
      bestSellingProducts,
      orderStatusDistribution,
    },
  });
});

// GET /api/admin/customers
const getAdminCustomers = asyncHandler(async (req, res) => {
  const customers = await prisma.user.findMany({
    where: { role: 'CUSTOMER' },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      isActive: true,
      createdAt: true,
      addresses: { select: { city: true, district: true, pincode: true }, take: 1 },
      orders: { select: { totalAmount: true, status: true } },
    },
    orderBy: { createdAt: 'desc' },
  });

  const enriched = customers.map((c) => {
    const totalOrders = c.orders.length;
    const totalSpent = c.orders
      .filter((o) => o.status !== 'CANCELLED')
      .reduce((s, o) => s + o.totalAmount, 0);
    return {
      id: c.id,
      name: c.name,
      email: c.email,
      phone: c.phone,
      isActive: c.isActive,
      createdAt: c.createdAt,
      city: c.addresses[0]?.city || 'Karnataka',
      totalOrders,
      totalSpent,
    };
  });

  res.json({ success: true, customers: enriched });
});

// GET /api/admin/inventory
const getAdminInventory = asyncHandler(async (req, res) => {
  const inventories = await prisma.inventory.findMany({
    include: {
      product: {
        select: {
          id: true,
          name: true,
          sku: true,
          productType: true,
          price: true,
          images: true,
          category: { select: { name: true } },
        },
      },
      movements: {
        orderBy: { createdAt: 'desc' },
        take: 5,
      },
    },
    orderBy: { stockQuantity: 'asc' },
  });

  res.json({ success: true, inventory: inventories });
});

// PATCH /api/admin/inventory/:id
const updateInventoryStock = asyncHandler(async (req, res) => {
  const { stockQuantity, lowStockThreshold, type = 'ADJUSTMENT', reason = 'Admin stock update' } =
    req.body;
  const existing = await prisma.inventory.findUnique({ where: { id: req.params.id } });
  if (!existing) throw new AppError('Inventory record not found.', 404);

  const newQty = parseInt(stockQuantity, 10);
  if (Number.isNaN(newQty) || newQty < 0) {
    throw new AppError('Stock quantity must be a non-negative integer.', 400);
  }

  const diff = newQty - existing.stockQuantity;
  const updated = await prisma.$transaction(async (tx) => {
    const inv = await tx.inventory.update({
      where: { id: existing.id },
      data: {
        stockQuantity: newQty,
        ...(lowStockThreshold !== undefined
          ? { lowStockThreshold: Math.max(1, parseInt(lowStockThreshold, 10) || 5) }
          : {}),
      },
      include: { product: { select: { id: true, name: true, sku: true } } },
    });

    if (diff !== 0) {
      await tx.inventoryMovement.create({
        data: {
          inventoryId: existing.id,
          productId: existing.productId,
          type: ['STOCK_IN', 'SALE', 'RETURN', 'ADJUSTMENT'].includes(type) ? type : 'ADJUSTMENT',
          quantityChange: diff,
          previousQuantity: existing.stockQuantity,
          newQuantity: newQty,
          reason: String(reason).slice(0, 200),
          performedById: req.user.id,
        },
      });
    }
    return inv;
  });

  res.json({ success: true, message: 'Inventory updated.', inventory: updated });
});

// Reviews Moderation
const getAdminReviews = asyncHandler(async (req, res) => {
  const reviews = await prisma.review.findMany({
    include: {
      user: { select: { name: true, email: true } },
      product: { select: { name: true, sku: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
  res.json({ success: true, reviews });
});

const toggleReviewApproval = asyncHandler(async (req, res) => {
  const existing = await prisma.review.findUnique({ where: { id: req.params.id } });
  if (!existing) throw new AppError('Review not found.', 404);

  const updated = await prisma.review.update({
    where: { id: existing.id },
    data: { isApproved: req.body.isApproved !== undefined ? Boolean(req.body.isApproved) : !existing.isApproved },
  });
  res.json({ success: true, review: updated });
});

const deleteReview = asyncHandler(async (req, res) => {
  await prisma.review.delete({ where: { id: req.params.id } });
  res.json({ success: true, message: 'Review deleted.' });
});

// Coupons CRUD
const getAdminCoupons = asyncHandler(async (req, res) => {
  const coupons = await prisma.coupon.findMany({ orderBy: { createdAt: 'desc' } });
  res.json({ success: true, coupons });
});

const createCoupon = asyncHandler(async (req, res) => {
  const { code, description, discountType, discountValue, minOrderAmount, maxDiscountAmount, usageLimit, validUntil } =
    req.body;
  if (!code || !discountType || !discountValue) {
    throw new AppError('Code, discount type, and value are required.', 400);
  }
  const coupon = await prisma.coupon.create({
    data: {
      code: String(code).trim().toUpperCase(),
      description: description || '',
      discountType,
      discountValue: parseInt(discountValue, 10),
      minOrderAmount: parseInt(minOrderAmount, 10) || 0,
      maxDiscountAmount: maxDiscountAmount ? parseInt(maxDiscountAmount, 10) : null,
      usageLimit: usageLimit ? parseInt(usageLimit, 10) : null,
      validUntil: validUntil ? new Date(validUntil) : new Date(Date.now() + 90 * 24 * 60 * 60 * 1000),
    },
  });
  res.status(201).json({ success: true, coupon });
});

const deleteCoupon = asyncHandler(async (req, res) => {
  await prisma.coupon.delete({ where: { id: req.params.id } });
  res.json({ success: true, message: 'Coupon deleted.' });
});

// Store Settings
const getAdminSettings = asyncHandler(async (req, res) => {
  const settings = await prisma.storeSettings.findUnique({ where: { id: 'default' } });
  res.json({ success: true, settings });
});

const updateAdminSettings = asyncHandler(async (req, res) => {
  const allowed = [
    'businessName',
    'tagline',
    'location',
    'phone',
    'email',
    'instagramHandle',
    'logoUrl',
    'heroBanners',
    'shippingPolicy',
    'returnPolicy',
    'privacyPolicy',
    'termsConditions',
    'taxRatePercent',
    'currency',
    'availableSizes',
  ];
  const data = {};
  for (const key of allowed) {
    if (req.body[key] !== undefined) data[key] = req.body[key];
  }
  if (data.taxRatePercent !== undefined) {
    data.taxRatePercent = Number(data.taxRatePercent) || 0;
  }

  const settings = await prisma.storeSettings.upsert({
    where: { id: 'default' },
    update: data,
    create: {
      id: 'default',
      businessName: data.businessName || 'ARCHITHA THREAD BANGLES',
      tagline: data.tagline || 'South Indian Handmade Thread Bangles',
      location: data.location || 'Bengaluru, Karnataka, India',
      phone: data.phone || '9035023606',
      email: data.email || 'care@archithabangles.in',
      instagramHandle: data.instagramHandle || '@architha_thread_bangles',
      shippingPolicy: data.shippingPolicy || 'We ship strictly within Karnataka, India.',
      returnPolicy: data.returnPolicy || 'Returns accepted for damaged ready-made items within 48 hours of delivery.',
      privacyPolicy: data.privacyPolicy || 'We respect your privacy and protect your data.',
      termsConditions: data.termsConditions || 'All orders are subject to Karnataka shipping availability.',
      ...data,
    },
  });
  res.json({ success: true, message: 'Store settings updated.', settings });
});

module.exports = {
  getAdminDashboard,
  getAdminAnalytics,
  getAdminCustomers,
  getAdminInventory,
  updateInventoryStock,
  getAdminReviews,
  toggleReviewApproval,
  deleteReview,
  getAdminCoupons,
  createCoupon,
  deleteCoupon,
  getAdminSettings,
  updateAdminSettings,
};
