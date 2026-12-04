const { prisma } = require('../config/postgres');
const { isMongoConnected } = require('../config/mongodb');
const ProductDesignSpecification = require('../models/ProductDesignSpecification');
const DesignTemplate = require('../models/DesignTemplate');
const { AppError, asyncHandler } = require('../middleware/errorHandler');
const { productAdminSchema, reviewSchema } = require('../validators/schemas');
const { resolveUploadedImageUrl } = require('../middleware/upload');

function slugify(text) {
  return String(text)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function attachStockSummary(product) {
  const totalStock = (product.inventory || []).reduce((sum, inv) => sum + inv.stockQuantity, 0);
  const lowStockThreshold = product.inventory?.[0]?.lowStockThreshold ?? 5;
  const inStock =
    product.productType !== 'READY_MADE' ? true : totalStock > 0;
  return {
    ...product,
    stockQuantity: totalStock,
    lowStockThreshold,
    inStock,
    isLowStock: product.productType === 'READY_MADE' && totalStock > 0 && totalStock <= lowStockThreshold,
  };
}

// GET /api/products
const getProducts = asyncHandler(async (req, res) => {
  const {
    search,
    category,
    minPrice,
    maxPrice,
    color,
    size,
    productType,
    availability,
    featured,
    bestSeller,
    sort = 'newest',
    page = 1,
    limit = 12,
    includeInactive,
  } = req.query;

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 12));
  const skip = (pageNum - 1) * limitNum;

  const where = {};
  if (!(includeInactive === 'true' && req.user?.role === 'ADMIN')) {
    where.isActive = true;
  }

  if (search) {
    const q = String(search).trim();
    where.OR = [
      { name: { contains: q, mode: 'insensitive' } },
      { description: { contains: q, mode: 'insensitive' } },
      { sku: { contains: q, mode: 'insensitive' } },
      { tags: { hasSome: [q.toLowerCase()] } },
    ];
  }

  if (category) {
    where.category = {
      OR: [{ slug: String(category) }, { id: String(category) }],
    };
  }

  if (minPrice || maxPrice) {
    where.price = {};
    if (minPrice) where.price.gte = parseInt(minPrice, 10);
    if (maxPrice) where.price.lte = parseInt(maxPrice, 10);
  }

  if (color) {
    where.threadColors = { has: String(color) };
  }

  if (size) {
    where.availableSizes = { has: String(size) };
  }

  if (productType && ['READY_MADE', 'MADE_TO_ORDER', 'CUSTOMISED'].includes(String(productType))) {
    where.productType = String(productType);
  }

  if (featured === 'true') where.isFeatured = true;
  if (bestSeller === 'true') where.isBestSeller = true;

  if (availability === 'in_stock') {
    where.inventory = { some: { stockQuantity: { gt: 0 } } };
  } else if (availability === 'made_to_order') {
    where.productType = { in: ['MADE_TO_ORDER', 'CUSTOMISED'] };
  }

  let orderBy = [{ createdAt: 'desc' }];
  if (sort === 'price_asc') orderBy = [{ price: 'asc' }];
  else if (sort === 'price_desc') orderBy = [{ price: 'desc' }];
  else if (sort === 'popular') orderBy = [{ isBestSeller: 'desc' }, { reviewCount: 'desc' }, { ratingAvg: 'desc' }];
  else if (sort === 'newest') orderBy = [{ createdAt: 'desc' }];

  const [total, rawProducts] = await Promise.all([
    prisma.product.count({ where }),
    prisma.product.findMany({
      where,
      include: {
        category: { select: { id: true, name: true, slug: true } },
        inventory: { select: { id: true, stockQuantity: true, lowStockThreshold: true, variantId: true } },
      },
      orderBy,
      skip,
      take: limitNum,
    }),
  ]);

  const products = rawProducts.map(attachStockSummary);

  res.json({
    success: true,
    products,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(total / limitNum),
    },
  });
});

// GET /api/products/:id (accepts UUID or slug)
const getProductById = asyncHandler(async (req, res) => {
  const param = req.params.id;
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(param);

  const product = await prisma.product.findFirst({
    where: isUuid ? { id: param } : { slug: param },
    include: {
      category: true,
      variants: { where: { isActive: true }, include: { inventory: true } },
      inventory: true,
      reviews: {
        where: { isApproved: true },
        include: { user: { select: { id: true, name: true } } },
        orderBy: { createdAt: 'desc' },
      },
    },
  });

  if (!product) {
    throw new AppError('Product not found.', 404);
  }

  // Enrich with flexible MongoDB ProductDesignSpecification (graceful degradation if MongoDB is down)
  let designSpecification = null;
  if (isMongoConnected()) {
    try {
      designSpecification = await ProductDesignSpecification.findOne({
        productId: product.id,
      }).lean();
    } catch {
      designSpecification = null;
    }
  }

  // Related products in same category
  const relatedRaw = await prisma.product.findMany({
    where: {
      categoryId: product.categoryId,
      id: { not: product.id },
      isActive: true,
    },
    include: {
      category: { select: { id: true, name: true, slug: true } },
      inventory: true,
    },
    take: 4,
    orderBy: [{ isBestSeller: 'desc' }, { createdAt: 'desc' }],
  });

  res.json({
    success: true,
    product: {
      ...attachStockSummary(product),
      designSpecification,
    },
    relatedProducts: relatedRaw.map(attachStockSummary),
  });
});

// POST /api/products/:id/reviews
const createProductReview = asyncHandler(async (req, res) => {
  const data = reviewSchema.parse(req.body);
  const product = await prisma.product.findUnique({ where: { id: req.params.id } });
  if (!product) throw new AppError('Product not found.', 404);

  const purchased = await prisma.orderItem.findFirst({
    where: {
      productId: product.id,
      order: { userId: req.user.id, status: { not: 'CANCELLED' } },
    },
  });

  const review = await prisma.review.upsert({
    where: {
      userId_productId: { userId: req.user.id, productId: product.id },
    },
    update: {
      rating: data.rating,
      title: data.title || null,
      comment: data.comment,
      isVerifiedPurchase: Boolean(purchased),
    },
    create: {
      userId: req.user.id,
      productId: product.id,
      rating: data.rating,
      title: data.title || null,
      comment: data.comment,
      isVerifiedPurchase: Boolean(purchased),
    },
    include: { user: { select: { id: true, name: true } } },
  });

  const stats = await prisma.review.aggregate({
    where: { productId: product.id, isApproved: true },
    _avg: { rating: true },
    _count: { rating: true },
  });

  await prisma.product.update({
    where: { id: product.id },
    data: {
      ratingAvg: Number((stats._avg.rating || 0).toFixed(1)),
      reviewCount: stats._count.rating || 0,
    },
  });

  res.status(201).json({ success: true, message: 'Thank you for your review!', review });
});

// GET /api/categories
const getCategories = asyncHandler(async (req, res) => {
  const categories = await prisma.category.findMany({
    where: req.query.includeInactive === 'true' ? {} : { isActive: true },
    orderBy: { displayOrder: 'asc' },
    include: {
      _count: { select: { products: { where: { isActive: true } } } },
    },
  });
  res.json({ success: true, categories });
});

// GET /api/design-templates (MongoDB)
const getDesignTemplates = asyncHandler(async (req, res) => {
  if (!isMongoConnected()) {
    return res.json({
      success: true,
      degraded: true,
      templates: [],
      message: 'Design templates temporarily unavailable.',
    });
  }
  const templates = await DesignTemplate.find({ isActive: true }).sort({ createdAt: 1 }).lean();
  res.json({ success: true, templates });
});

// GET /api/store-settings
const getPublicStoreSettings = asyncHandler(async (req, res) => {
  let settings = await prisma.storeSettings.findUnique({ where: { id: 'default' } });
  if (!settings) {
    settings = {
      businessName: 'ARCHITHA THREAD BANGLES',
      tagline: 'South Indian Handmade Thread Bangles',
      location: 'Bengaluru, Karnataka, India',
      phone: '9035023606',
      email: 'care@archithabangles.in',
      instagramHandle: '@architha_thread_bangles',
      currency: 'INR',
      availableSizes: ['2.2', '2.4', '2.6', '2.8', '2.10'],
    };
  }
  res.json({ success: true, settings });
});

// POST /api/newsletter
const subscribeNewsletter = asyncHandler(async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new AppError('Please enter a valid email address.', 400);
  }
  await prisma.newsletterSubscriber.upsert({
    where: { email },
    update: { isActive: true },
    create: { email },
  });
  res.status(201).json({
    success: true,
    message: 'Thank you for joining the ARCHITHA Silk Circle!',
  });
});

// ================= ADMIN PRODUCT & CATEGORY CRUD =================

const createProduct = asyncHandler(async (req, res) => {
  const data = productAdminSchema.parse(req.body);
  const slug = slugify(data.name);

  const created = await prisma.$transaction(async (tx) => {
    const prod = await tx.product.create({
      data: {
        name: data.name,
        slug,
        sku: data.sku.toUpperCase(),
        categoryId: data.categoryId,
        description: data.description,
        shortDescription: data.shortDescription || data.description.slice(0, 140),
        price: data.price,
        discountPrice: data.discountPrice || null,
        images: data.images,
        productType: data.productType,
        threadColors: data.threadColors,
        materials: data.materials,
        stoneDetails: data.stoneDetails || null,
        availableSizes: data.availableSizes,
        isCustomizable: data.isCustomizable,
        productionDays: data.productionDays,
        isFeatured: data.isFeatured,
        isBestSeller: data.isBestSeller,
        isActive: data.isActive,
        tags: data.tags,
      },
      include: { category: true },
    });

    const inv = await tx.inventory.create({
      data: {
        productId: prod.id,
        stockQuantity: data.stockQuantity,
        lowStockThreshold: data.lowStockThreshold,
      },
    });

    await tx.inventoryMovement.create({
      data: {
        inventoryId: inv.id,
        productId: prod.id,
        type: 'STOCK_IN',
        quantityChange: data.stockQuantity,
        previousQuantity: 0,
        newQuantity: data.stockQuantity,
        reason: 'Initial product stock',
        performedById: req.user.id,
      },
    });

    return prod;
  });

  // Persist flexible ProductDesignSpecification in MongoDB when available
  if (isMongoConnected()) {
    try {
      const spec = await ProductDesignSpecification.create({
        productId: created.id,
        productSku: created.sku,
        ...(data.designSpec || {}),
        careInstructions: data.designSpec?.careInstructions || [
          'Store in a dry, airtight cotton-lined jewellery box.',
          'Keep away from water, perfumes, and direct moisture.',
          'Wipe gently with a dry soft muslin cloth after wear.',
        ],
      });
      await prisma.product.update({
        where: { id: created.id },
        data: { mongoSpecId: String(spec._id) },
      });
    } catch {
      // Non-fatal cross-DB write
    }
  }

  res.status(201).json({ success: true, message: 'Product created successfully.', product: created });
});

const updateProduct = asyncHandler(async (req, res) => {
  const existing = await prisma.product.findUnique({
    where: { id: req.params.id },
    include: { inventory: true },
  });
  if (!existing) throw new AppError('Product not found.', 404);

  const data = productAdminSchema.partial().parse(req.body);
  const updateData = { ...data };
  delete updateData.stockQuantity;
  delete updateData.lowStockThreshold;
  delete updateData.designSpec;

  if (data.name && data.name !== existing.name) {
    updateData.slug = slugify(data.name);
  }
  if (data.sku) {
    updateData.sku = data.sku.toUpperCase();
  }

  const updated = await prisma.product.update({
    where: { id: existing.id },
    data: updateData,
    include: { category: true, inventory: true },
  });

  if (typeof data.stockQuantity === 'number' || typeof data.lowStockThreshold === 'number') {
    const mainInv = existing.inventory.find((i) => !i.variantId) || existing.inventory[0];
    if (mainInv) {
      const newQty = typeof data.stockQuantity === 'number' ? data.stockQuantity : mainInv.stockQuantity;
      const diff = newQty - mainInv.stockQuantity;
      await prisma.inventory.update({
        where: { id: mainInv.id },
        data: {
          stockQuantity: newQty,
          lowStockThreshold: data.lowStockThreshold ?? mainInv.lowStockThreshold,
        },
      });
      if (diff !== 0) {
        await prisma.inventoryMovement.create({
          data: {
            inventoryId: mainInv.id,
            productId: existing.id,
            type: 'ADJUSTMENT',
            quantityChange: diff,
            previousQuantity: mainInv.stockQuantity,
            newQuantity: newQty,
            reason: 'Admin product update',
            performedById: req.user.id,
          },
        });
      }
    }
  }

  if (data.designSpec && isMongoConnected()) {
    try {
      await ProductDesignSpecification.findOneAndUpdate(
        { productId: existing.id },
        { $set: { ...data.designSpec, productSku: updated.sku } },
        { upsert: true }
      );
    } catch {
      // Non-fatal
    }
  }

  res.json({ success: true, message: 'Product updated successfully.', product: attachStockSummary(updated) });
});

const deleteProduct = asyncHandler(async (req, res) => {
  const existing = await prisma.product.findUnique({ where: { id: req.params.id } });
  if (!existing) throw new AppError('Product not found.', 404);

  await prisma.product.delete({ where: { id: existing.id } });

  if (isMongoConnected()) {
    ProductDesignSpecification.deleteOne({ productId: existing.id }).catch(() => {});
  }

  res.json({ success: true, message: 'Product deleted successfully.' });
});

const uploadProductImage = asyncHandler(async (req, res) => {
  const files = req.files || (req.file ? [req.file] : []);
  if (!files.length) {
    throw new AppError('Please attach at least one image file.', 400);
  }
  const urls = [];
  for (const file of files) {
    const url = await resolveUploadedImageUrl(file, 'products');
    if (url) urls.push(url);
  }
  res.status(201).json({ success: true, urls });
});

const createCategory = asyncHandler(async (req, res) => {
  const { name, description, imageUrl, displayOrder, isActive } = req.body;
  if (!name || !description) {
    throw new AppError('Category name and description are required.', 400);
  }
  const category = await prisma.category.create({
    data: {
      name: String(name).trim(),
      slug: slugify(name),
      description: String(description).trim(),
      imageUrl: imageUrl || null,
      displayOrder: parseInt(displayOrder, 10) || 0,
      isActive: isActive !== false,
    },
  });
  res.status(201).json({ success: true, message: 'Category created.', category });
});

const updateCategory = asyncHandler(async (req, res) => {
  const { name, description, imageUrl, displayOrder, isActive } = req.body;
  const existing = await prisma.category.findUnique({ where: { id: req.params.id } });
  if (!existing) throw new AppError('Category not found.', 404);

  const category = await prisma.category.update({
    where: { id: existing.id },
    data: {
      ...(name ? { name: String(name).trim(), slug: slugify(name) } : {}),
      ...(description ? { description: String(description).trim() } : {}),
      ...(imageUrl !== undefined ? { imageUrl } : {}),
      ...(displayOrder !== undefined ? { displayOrder: parseInt(displayOrder, 10) || 0 } : {}),
      ...(isActive !== undefined ? { isActive: Boolean(isActive) } : {}),
    },
  });
  res.json({ success: true, message: 'Category updated.', category });
});

const deleteCategory = asyncHandler(async (req, res) => {
  const count = await prisma.product.count({ where: { categoryId: req.params.id } });
  if (count > 0) {
    throw new AppError(
      `Cannot delete category while ${count} product(s) are assigned to it. Reassign products first.`,
      400
    );
  }
  await prisma.category.delete({ where: { id: req.params.id } });
  res.json({ success: true, message: 'Category deleted.' });
});

module.exports = {
  getProducts,
  getProductById,
  createProductReview,
  getCategories,
  getDesignTemplates,
  getPublicStoreSettings,
  subscribeNewsletter,
  createProduct,
  updateProduct,
  deleteProduct,
  uploadProductImage,
  createCategory,
  updateCategory,
  deleteCategory,
};
