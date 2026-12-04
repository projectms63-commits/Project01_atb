const bcrypt = require('bcryptjs');
const { prisma, connectPostgres, disconnectPostgres } = require('../config/postgres');
const { connectMongoDB, disconnectMongoDB, isMongoConnected } = require('../config/mongodb');
const ProductDesignSpecification = require('../models/ProductDesignSpecification');
const DesignTemplate = require('../models/DesignTemplate');
const { CustomDesignRequest } = require('../models/CustomDesignRequest');
const CustomProductionNote = require('../models/CustomProductionNote');
const { CATEGORIES, buildProductsCatalog } = require('./productCatalogData');
const logger = require('../utils/logger');

function slugify(text) {
  return String(text)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

const KARNATAKA_ZONES = [
  {
    name: 'Bengaluru Metropolitan',
    baseShippingFee: 59,
    freeShippingThreshold: 1299,
    estimatedDaysMin: 1,
    estimatedDaysMax: 2,
    pincodes: [
      { pincode: '560001', city: 'Bengaluru', district: 'Bengaluru Urban' },
      { pincode: '560002', city: 'Bengaluru', district: 'Bengaluru Urban' },
      { pincode: '560003', city: 'Bengaluru', district: 'Bengaluru Urban' },
      { pincode: '560004', city: 'Bengaluru', district: 'Bengaluru Urban' },
      { pincode: '560008', city: 'Bengaluru', district: 'Bengaluru Urban' },
      { pincode: '560011', city: 'Bengaluru', district: 'Bengaluru Urban' },
      { pincode: '560017', city: 'Bengaluru', district: 'Bengaluru Urban' },
      { pincode: '560025', city: 'Bengaluru', district: 'Bengaluru Urban' },
      { pincode: '560034', city: 'Bengaluru', district: 'Bengaluru Urban' },
      { pincode: '560037', city: 'Bengaluru', district: 'Bengaluru Urban' },
      { pincode: '560038', city: 'Bengaluru', district: 'Bengaluru Urban' },
      { pincode: '560041', city: 'Bengaluru', district: 'Bengaluru Urban' },
      { pincode: '560043', city: 'Bengaluru', district: 'Bengaluru Urban' },
      { pincode: '560066', city: 'Bengaluru', district: 'Bengaluru Urban' },
      { pincode: '560068', city: 'Bengaluru', district: 'Bengaluru Urban' },
      { pincode: '560070', city: 'Bengaluru', district: 'Bengaluru Urban' },
      { pincode: '560076', city: 'Bengaluru', district: 'Bengaluru Urban' },
      { pincode: '560078', city: 'Bengaluru', district: 'Bengaluru Urban' },
      { pincode: '560095', city: 'Bengaluru', district: 'Bengaluru Urban' },
      { pincode: '560100', city: 'Bengaluru', district: 'Bengaluru Urban' },
      { pincode: '560102', city: 'Bengaluru', district: 'Bengaluru Urban' },
      { pincode: '560103', city: 'Bengaluru', district: 'Bengaluru Urban' },
    ],
  },
  {
    name: 'South & Central Karnataka',
    baseShippingFee: 79,
    freeShippingThreshold: 1499,
    estimatedDaysMin: 2,
    estimatedDaysMax: 4,
    pincodes: [
      { pincode: '570001', city: 'Mysuru', district: 'Mysuru' },
      { pincode: '570004', city: 'Mysuru', district: 'Mysuru' },
      { pincode: '570009', city: 'Mysuru', district: 'Mysuru' },
      { pincode: '570012', city: 'Mysuru', district: 'Mysuru' },
      { pincode: '571401', city: 'Mandya', district: 'Mandya' },
      { pincode: '572101', city: 'Tumakuru', district: 'Tumakuru' },
      { pincode: '572102', city: 'Tumakuru', district: 'Tumakuru' },
      { pincode: '573201', city: 'Hassan', district: 'Hassan' },
      { pincode: '577001', city: 'Davanagere', district: 'Davanagere' },
      { pincode: '577002', city: 'Davanagere', district: 'Davanagere' },
      { pincode: '577101', city: 'Chikkamagaluru', district: 'Chikkamagaluru' },
      { pincode: '577201', city: 'Shivamogga', district: 'Shivamogga' },
      { pincode: '577202', city: 'Shivamogga', district: 'Shivamogga' },
      { pincode: '563101', city: 'Kolar', district: 'Kolar' },
      { pincode: '571201', city: 'Madikeri', district: 'Kodagu' },
    ],
  },
  {
    name: 'Coastal & North Karnataka',
    baseShippingFee: 99,
    freeShippingThreshold: 1799,
    estimatedDaysMin: 3,
    estimatedDaysMax: 5,
    pincodes: [
      { pincode: '575001', city: 'Mangaluru', district: 'Dakshina Kannada' },
      { pincode: '575002', city: 'Mangaluru', district: 'Dakshina Kannada' },
      { pincode: '575003', city: 'Mangaluru', district: 'Dakshina Kannada' },
      { pincode: '576101', city: 'Udupi', district: 'Udupi' },
      { pincode: '580001', city: 'Dharwad', district: 'Dharwad' },
      { pincode: '580020', city: 'Hubballi', district: 'Dharwad' },
      { pincode: '580021', city: 'Hubballi', district: 'Dharwad' },
      { pincode: '580029', city: 'Hubballi', district: 'Dharwad' },
      { pincode: '590001', city: 'Belagavi', district: 'Belagavi' },
      { pincode: '590002', city: 'Belagavi', district: 'Belagavi' },
      { pincode: '590006', city: 'Belagavi', district: 'Belagavi' },
      { pincode: '583101', city: 'Ballari', district: 'Ballari' },
      { pincode: '585101', city: 'Kalaburagi', district: 'Kalaburagi' },
      { pincode: '585102', city: 'Kalaburagi', district: 'Kalaburagi' },
      { pincode: '586101', city: 'Vijayapura', district: 'Vijayapura' },
    ],
  },
];

const DESIGN_TEMPLATES = [
  {
    code: 'TPL-KANCHI-BRIDAL',
    name: 'Kanchipuram Bridal Silk Stack',
    categorySlug: 'bridal-collection',
    description: 'Opulent bridal layout combining wide kundan center kadas with pearl-bordered silk bangles.',
    basePriceInr: 2199,
    defaultBangleCount: 12,
    suggestedColors: [
      { name: 'Royal Crimson', hex: '#8E1F32' },
      { name: 'Antique Gold', hex: '#B89A65' },
      { name: 'Emerald Green', hex: '#1B5E42' },
      { name: 'Rani Pink', hex: '#C23874' },
    ],
    stoneOptions: [
      { name: 'Classic Kundan', extraPrice: 120 },
      { name: 'Uncut Gold Kundan', extraPrice: 180 },
      { name: 'Temple Kemp Stones', extraPrice: 240 },
    ],
    beadOptions: [
      { name: 'Gold Seed Beads', extraPrice: 40 },
      { name: 'Ivory Freshwater Pearls', extraPrice: 120 },
      { name: 'Antique Brass Ghungroo', extraPrice: 150 },
    ],
    decorativeElements: [
      { name: 'Temple Coin Charms', extraPrice: 140 },
      { name: 'Bridal Hanging Jhumki', extraPrice: 220 },
      { name: 'Peacock Filigree Accent', extraPrice: 180 },
    ],
    designPatterns: [
      { name: 'Kundan Floral Cluster', extraPrice: 120 },
      { name: 'Temple Arch Border', extraPrice: 150 },
      { name: 'Diagonal Zari Weave', extraPrice: 60 },
    ],
    estimatedDays: 7,
    previewStyle: 'bridal-kundan',
  },
  {
    code: 'TPL-MALLIGE-LAVENDER',
    name: 'Architha Mallige Signature Stack',
    categorySlug: 'traditional-thread-bangles',
    description: 'Soft lavender and jasmine cream mulberry silk bangles with pearl bud detailing.',
    basePriceInr: 899,
    defaultBangleCount: 6,
    suggestedColors: [
      { name: 'Primary Lavender', hex: '#B9A3D6' },
      { name: 'Deep Lavender', hex: '#9277B7' },
      { name: 'Warm Cream', hex: '#F8F3EA' },
      { name: 'Antique Gold', hex: '#B89A65' },
    ],
    stoneOptions: [
      { name: 'None', extraPrice: 0 },
      { name: 'Classic Kundan', extraPrice: 120 },
      { name: 'Zircon Sparkle Line', extraPrice: 160 },
    ],
    beadOptions: [
      { name: 'Ivory Freshwater Pearls', extraPrice: 120 },
      { name: 'Gold Ball Chain Trim', extraPrice: 90 },
    ],
    decorativeElements: [
      { name: 'Jasmine Floral Motif', extraPrice: 100 },
      { name: 'Zari Criss-Cross Weave', extraPrice: 80 },
    ],
    designPatterns: [
      { name: 'Classic Silk Wrap', extraPrice: 0 },
      { name: 'Dual-Tone Ombre Wrap', extraPrice: 90 },
    ],
    estimatedDays: 4,
    previewStyle: 'mallige-lavender',
  },
  {
    code: 'TPL-MYSURU-FESTIVE',
    name: 'Mysuru Dasara Festive Kada Set',
    categorySlug: 'festive-collection',
    description: 'Celebratory South Indian silk thread bangles featuring rich zari lattice and ghungroo charm accents.',
    basePriceInr: 1199,
    defaultBangleCount: 8,
    suggestedColors: [
      { name: 'Peacock Teal', hex: '#146B72' },
      { name: 'Marigold Gold', hex: '#D49B35' },
      { name: 'Magenta Pink', hex: '#B02A6A' },
      { name: 'Deep Lavender', hex: '#9277B7' },
    ],
    stoneOptions: [
      { name: 'Classic Kundan', extraPrice: 120 },
      { name: 'Ruby & Emerald Kundan', extraPrice: 220 },
    ],
    beadOptions: [
      { name: 'Antique Brass Ghungroo', extraPrice: 150 },
      { name: 'Gold Ball Chain Trim', extraPrice: 90 },
    ],
    decorativeElements: [
      { name: 'Zari Criss-Cross Weave', extraPrice: 80 },
      { name: 'Peacock Filigree Accent', extraPrice: 180 },
    ],
    designPatterns: [
      { name: 'Diagonal Zari Weave', extraPrice: 60 },
      { name: 'Temple Arch Border', extraPrice: 150 },
    ],
    estimatedDays: 5,
    previewStyle: 'mysuru-festive',
  },
  {
    code: 'TPL-DAILY-PASTEL',
    name: 'Featherlight Daily Pastel Quartet',
    categorySlug: 'daily-wear',
    description: 'Minimalist smooth-wrapped slim silk bangles tailored for daily comfort and cotton handlooms.',
    basePriceInr: 499,
    defaultBangleCount: 4,
    suggestedColors: [
      { name: 'Primary Lavender', hex: '#B9A3D6' },
      { name: 'Soft Sand', hex: '#E7D8C5' },
      { name: 'Dusty Rose', hex: '#D4A5A5' },
      { name: 'Sage Green', hex: '#8FA998' },
    ],
    stoneOptions: [
      { name: 'None', extraPrice: 0 },
      { name: 'Zircon Sparkle Line', extraPrice: 160 },
    ],
    beadOptions: [
      { name: 'None', extraPrice: 0 },
      { name: 'Gold Seed Beads', extraPrice: 40 },
    ],
    decorativeElements: [{ name: 'Zari Criss-Cross Weave', extraPrice: 80 }],
    designPatterns: [
      { name: 'Classic Silk Wrap', extraPrice: 0 },
      { name: 'Dual-Tone Ombre Wrap', extraPrice: 90 },
    ],
    estimatedDays: 3,
    previewStyle: 'daily-minimal',
  },
];

async function seedAll() {
  const pgOk = await connectPostgres();
  if (!pgOk) {
    throw new Error('PostgreSQL must be connected to run seedAll.js');
  }
  const mongoOk = await connectMongoDB();

  console.log('1. Seeding Store Settings...');
  await prisma.storeSettings.upsert({
    where: { id: 'default' },
    update: {},
    create: {
      id: 'default',
      businessName: 'ARCHITHA THREAD BANGLES',
      tagline: 'South Indian Handmade Thread Bangles',
      location: 'Bengaluru, Karnataka, India',
      phone: '9035023606',
      email: 'care@archithabangles.in',
      instagramHandle: '@architha_thread_bangles',
      logoUrl: '/images/hero/hero-banner.jpg',
      heroBanners: [
        {
          headline: 'Every Thread Tells a Story.',
          subheadline: 'Handcrafted Elegance, Inspired by Tradition.',
          cta: 'Shop Collection',
        },
        {
          headline: 'Beautifully Made. Personally Yours.',
          subheadline: 'Bespoke South Indian Silk Thread Bangles from Bengaluru.',
          cta: 'Customise Your Bangles',
        },
      ],
      shippingPolicy:
        'ARCHITHA THREAD BANGLES ships exclusively within Karnataka, India (including Bengaluru, Mysuru, Mangaluru, Hubballi, Belagavi, Davanagere, Tumakuru, Shivamogga, Udupi, and other serviceable Karnataka PIN codes). Ready-made orders dispatch within 1–2 business days; made-to-order and customised designs are handcrafted in 3–8 days before dispatch. Delivery timeframes shown at checkout are indicative estimates and not guaranteed SLAs.',
      returnPolicy:
        'Ready-made bangles may be exchanged or returned within 48 hours of delivery if received damaged (unboxing video requested). Because made-to-order and customised silk thread bangles are handcrafted specifically to your size and saree shades, they are non-returnable unless damaged in transit.',
      privacyPolicy:
        'We collect only the information required to craft, ship, and support your ARCHITHA orders within Karnataka. We never sell customer data or store real banking credentials.',
      termsConditions:
        'All orders placed on ARCHITHA THREAD BANGLES are subject to Karnataka PIN code serviceability verification and artisan availability. Visual customiser previews are artistic approximations; slight handcraft variations make every silk bangle uniquely yours.',
      taxRatePercent: 0,
      currency: 'INR',
      availableSizes: ['2.2', '2.4', '2.6', '2.8', '2.10'],
    },
  });

  console.log('2. Seeding Karnataka Shipping Zones & Serviceable PIN Codes...');
  for (const z of KARNATAKA_ZONES) {
    const zone = await prisma.shippingZone.upsert({
      where: { name: z.name },
      update: {
        baseShippingFee: z.baseShippingFee,
        freeShippingThreshold: z.freeShippingThreshold,
        estimatedDaysMin: z.estimatedDaysMin,
        estimatedDaysMax: z.estimatedDaysMax,
      },
      create: {
        name: z.name,
        state: 'Karnataka',
        baseShippingFee: z.baseShippingFee,
        freeShippingThreshold: z.freeShippingThreshold,
        estimatedDaysMin: z.estimatedDaysMin,
        estimatedDaysMax: z.estimatedDaysMax,
      },
    });

    for (const p of z.pincodes) {
      await prisma.serviceablePincode.upsert({
        where: { pincode: p.pincode },
        update: { city: p.city, district: p.district, zoneId: zone.id, isActive: true },
        create: {
          pincode: p.pincode,
          city: p.city,
          district: p.district,
          state: 'Karnataka',
          zoneId: zone.id,
        },
      });
    }
  }

  console.log('3. Seeding Users (Admin + Demo Karnataka Customers)...');
  const adminHash = await bcrypt.hash('Admin@Architha2026', 12);
  const custHash = await bcrypt.hash('Customer@123', 12);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@archithabangles.in' },
    update: {},
    create: {
      name: 'Architha Studio Admin',
      email: 'admin@archithabangles.in',
      phone: '9035023606',
      passwordHash: adminHash,
      role: 'ADMIN',
    },
  });

  const customerSeeds = [
    {
      name: 'Ananya Rao',
      email: 'ananya.rao@example.com',
      phone: '9845012345',
      addr: {
        fullName: 'Ananya Rao',
        phone: '9845012345',
        houseFlat: 'No. 42, Mallige Residency',
        street: '4th Block, 11th Main',
        area: 'Jayanagar',
        landmark: 'Near Jayanagar Complex',
        city: 'Bengaluru',
        district: 'Bengaluru Urban',
        state: 'Karnataka',
        country: 'India',
        pincode: '560011',
        isDefault: true,
      },
    },
    {
      name: 'Kavya Gowda',
      email: 'kavya.gowda@example.com',
      phone: '9880123456',
      addr: {
        fullName: 'Kavya Gowda',
        phone: '9880123456',
        houseFlat: 'No. 18, Chamundi Krupa',
        street: 'Kalidasa Road',
        area: 'V.V. Mohalla',
        landmark: 'Opposite Heritage Park',
        city: 'Mysuru',
        district: 'Mysuru',
        state: 'Karnataka',
        country: 'India',
        pincode: '570001',
        isDefault: true,
      },
    },
    {
      name: 'Shreya Kulkarni',
      email: 'shreya.kulkarni@example.com',
      phone: '9741234567',
      addr: {
        fullName: 'Shreya Kulkarni',
        phone: '9741234567',
        houseFlat: 'Plot 7, Shirur Park',
        street: 'Vidyanagar Main Road',
        area: 'Vidyanagar',
        landmark: 'Near BVB Campus',
        city: 'Hubballi',
        district: 'Dharwad',
        state: 'Karnataka',
        country: 'India',
        pincode: '580021',
        isDefault: true,
      },
    },
  ];

  const seededCustomers = [];
  for (const cs of customerSeeds) {
    const user = await prisma.user.upsert({
      where: { email: cs.email },
      update: {},
      create: {
        name: cs.name,
        email: cs.email,
        phone: cs.phone,
        passwordHash: custHash,
        role: 'CUSTOMER',
      },
    });
    const existingAddr = await prisma.address.findFirst({ where: { userId: user.id } });
    let addr = existingAddr;
    if (!addr) {
      addr = await prisma.address.create({ data: { ...cs.addr, userId: user.id } });
    }
    seededCustomers.push({ user, addr });
  }

  console.log('4. Seeding 6 Categories...');
  const catMap = new Map();
  for (const c of CATEGORIES) {
    const cat = await prisma.category.upsert({
      where: { slug: c.slug },
      update: {
        name: c.name,
        description: c.description,
        imageUrl: c.imageUrl,
        displayOrder: c.displayOrder,
      },
      create: c,
    });
    catMap.set(c.slug, cat);
  }

  console.log('5. Seeding 66 Unique Products + Inventory + MongoDB Design Specs...');
  const catalog = buildProductsCatalog();
  const seededProducts = [];

  for (const p of catalog) {
    const category = catMap.get(p.cat);
    const slug = slugify(p.name);

    const product = await prisma.product.upsert({
      where: { sku: p.sku },
      update: {
        name: p.name,
        slug,
        images: p.images,
        price: p.price,
        discountPrice: p.discountPrice,
        description: p.desc,
        shortDescription: p.desc.slice(0, 140),
        productType: p.type,
        threadColors: p.colors,
        materials: p.materials,
        stoneDetails: p.stoneDetails,
        isCustomizable: p.customizable,
        productionDays: p.days,
        isFeatured: p.featured,
        isBestSeller: p.bestSeller,
        tags: p.tags,
      },
      create: {
        name: p.name,
        slug,
        sku: p.sku,
        categoryId: category.id,
        description: p.desc,
        shortDescription: p.desc.slice(0, 140),
        price: p.price,
        discountPrice: p.discountPrice,
        images: p.images,
        productType: p.type,
        threadColors: p.colors,
        materials: p.materials,
        stoneDetails: p.stoneDetails,
        availableSizes: ['2.2', '2.4', '2.6', '2.8', '2.10'],
        isCustomizable: p.customizable,
        productionDays: p.days,
        isFeatured: p.featured,
        isBestSeller: p.bestSeller,
        tags: p.tags,
        ratingAvg: 4.8,
        reviewCount: 0,
      },
    });

    const existingInv = await prisma.inventory.findFirst({
      where: { productId: product.id, variantId: null },
    });
    if (!existingInv) {
      const inv = await prisma.inventory.create({
        data: {
          productId: product.id,
          stockQuantity: p.stock,
          lowStockThreshold: 5,
        },
      });
      await prisma.inventoryMovement.create({
        data: {
          inventoryId: inv.id,
          productId: product.id,
          type: 'STOCK_IN',
          quantityChange: p.stock,
          previousQuantity: 0,
          newQuantity: p.stock,
          reason: 'Initial studio inventory seed',
          performedById: admin.id,
        },
      });
    }

    if (mongoOk && isMongoConnected()) {
      const spec = await ProductDesignSpecification.findOneAndUpdate(
        { productId: product.id },
        {
          $set: {
            productId: product.id,
            productSku: product.sku,
            silkGrade: 'Premium South Indian Art Mulberry Silk (Lustre Grade A)',
            baseMaterial:
              p.type === 'READY_MADE'
                ? 'Lightweight Smooth-Edge Acrylic Bangle Base'
                : 'Reinforced Artisanal Bridal Acrylic Base',
            wrappingTechnique: 'Hand-tensioned multi-strand silk wrap with concealed seam finish',
            embellishmentDetails: p.stoneDetails,
            craftsmanshipHours: p.days * 2,
            artisanNotes: `Handcrafted in Bengaluru for our ${category.name} line.`,
            careInstructions: [
              'Store in the provided moisture-free cotton-lined ARCHITHA box.',
              'Avoid direct contact with water, perfumes, hairspray, and lotions.',
              'Wipe gently with a dry soft muslin cloth after each wear.',
            ],
            occasionTags: p.tags,
            customizationMatrix: {
              allowColorChoice: p.customizable,
              allowCustomMeasurement: p.customizable,
              allowStoneChoice: p.customizable,
              allowBeadChoice: p.customizable,
              allowDecorativeElements: p.customizable,
              allowReferenceUpload: p.customizable,
              availablePatterns: [
                'Classic Silk Wrap',
                'Diagonal Zari Weave',
                'Kundan Floral Cluster',
                'Temple Arch Border',
                'Dual-Tone Ombre Wrap',
              ],
              availableStones: [
                { name: 'None', extraPrice: 0 },
                { name: 'Classic Kundan', extraPrice: 120 },
                { name: 'Uncut Gold Kundan', extraPrice: 180 },
                { name: 'Ruby & Emerald Kundan', extraPrice: 220 },
                { name: 'Zircon Sparkle Line', extraPrice: 160 },
                { name: 'Temple Kemp Stones', extraPrice: 240 },
              ],
              availableBeads: [
                { name: 'None', extraPrice: 0 },
                { name: 'Gold Seed Beads', extraPrice: 40 },
                { name: 'Ivory Freshwater Pearls', extraPrice: 120 },
                { name: 'Antique Brass Ghungroo', extraPrice: 150 },
                { name: 'Gold Ball Chain Trim', extraPrice: 90 },
              ],
              availableDecorations: [
                { name: 'Temple Coin Charms', extraPrice: 140 },
                { name: 'Jasmine Floral Motif', extraPrice: 100 },
                { name: 'Peacock Filigree Accent', extraPrice: 180 },
                { name: 'Zari Criss-Cross Weave', extraPrice: 80 },
                { name: 'Bridal Hanging Jhumki', extraPrice: 220 },
              ],
              bangleCountOptions: [2, 4, 6, 8, 12, 16, 24],
            },
          },
        },
        { upsert: true, new: true }
      );
      if (product.mongoSpecId !== String(spec._id)) {
        await prisma.product.update({
          where: { id: product.id },
          data: { mongoSpecId: String(spec._id) },
        });
      }
    }

    seededProducts.push(product);
  }

  console.log('6. Seeding Coupons...');
  const coupons = [
    {
      code: 'ARCHITHA10',
      description: '10% off on orders ₹999 and above (max ₹350 discount)',
      discountType: 'PERCENTAGE',
      discountValue: 10,
      minOrderAmount: 999,
      maxDiscountAmount: 350,
      validUntil: new Date('2027-12-31'),
    },
    {
      code: 'BRIDAL250',
      description: 'Flat ₹250 off on Bridal & Custom stacks ₹2,499+',
      discountType: 'FLAT',
      discountValue: 250,
      minOrderAmount: 2499,
      maxDiscountAmount: 250,
      validUntil: new Date('2027-12-31'),
    },
    {
      code: 'KARNATAKA100',
      description: 'Flat ₹100 welcome savings across Karnataka orders ₹799+',
      discountType: 'FLAT',
      discountValue: 100,
      minOrderAmount: 799,
      maxDiscountAmount: 100,
      validUntil: new Date('2027-12-31'),
    },
  ];
  for (const cp of coupons) {
    await prisma.coupon.upsert({ where: { code: cp.code }, update: {}, create: cp });
  }

  console.log('7. Seeding Demo Reviews & Sample Historical Orders for Analytics...');
  const existingOrdersCount = await prisma.order.count();
  if (existingOrdersCount === 0 && seededProducts.length >= 20) {
    const sampleOrders = [
      {
        orderNumber: 'ARC-2026-SEED01',
        custIdx: 0,
        prodIndices: [0, 11],
        status: 'DELIVERED',
        paymentMethod: 'UPI_SIMULATED',
        daysAgo: 42,
      },
      {
        orderNumber: 'ARC-2026-SEED02',
        custIdx: 1,
        prodIndices: [12, 22],
        status: 'DELIVERED',
        paymentMethod: 'CARD_SIMULATED',
        daysAgo: 28,
      },
      {
        orderNumber: 'ARC-2026-SEED03',
        custIdx: 2,
        prodIndices: [33, 44],
        status: 'DISPATCHED',
        paymentMethod: 'UPI_SIMULATED',
        daysAgo: 12,
      },
      {
        orderNumber: 'ARC-2026-SEED04',
        custIdx: 0,
        prodIndices: [13, 34],
        status: 'IN_PRODUCTION',
        paymentMethod: 'UPI_SIMULATED',
        daysAgo: 5,
      },
      {
        orderNumber: 'ARC-2026-SEED05',
        custIdx: 1,
        prodIndices: [23, 45],
        status: 'CONFIRMED',
        paymentMethod: 'COD',
        daysAgo: 1,
      },
    ];

    for (const so of sampleOrders) {
      const { user, addr } = seededCustomers[so.custIdx];
      const items = so.prodIndices.map((idx) => {
        const prod = seededProducts[idx];
        const unit = prod.discountPrice || prod.price;
        return {
          productId: prod.id,
          productNameSnapshot: prod.name,
          skuSnapshot: prod.sku,
          imageSnapshot: prod.images[0],
          size: '2.4',
          quantity: 1,
          unitPrice: unit,
          extraPrice: 0,
          lineTotal: unit,
          productType: prod.productType,
        };
      });
      const subtotal = items.reduce((s, i) => s + i.lineTotal, 0);
      const shippingFee = subtotal >= 1499 ? 0 : 79;
      const totalAmount = subtotal + shippingFee;
      const createdAt = new Date(Date.now() - so.daysAgo * 24 * 60 * 60 * 1000);

      const order = await prisma.order.create({
        data: {
          orderNumber: so.orderNumber,
          userId: user.id,
          addressId: addr.id,
          addressSnapshot: addr,
          subtotal,
          discountAmount: 0,
          shippingFee,
          taxAmount: 0,
          totalAmount,
          status: so.status,
          paymentStatus: so.paymentMethod === 'COD' && so.status !== 'DELIVERED' ? 'PENDING' : 'PAID',
          paymentMethod: so.paymentMethod,
          dispatchCourier: so.status === 'DISPATCHED' || so.status === 'DELIVERED' ? 'Karnataka Express Courier' : null,
          trackingNumber: so.status === 'DISPATCHED' || so.status === 'DELIVERED' ? `KA${so.orderNumber.slice(-6)}99` : null,
          estimatedDelivery: 'Estimated 2–4 business days across Karnataka',
          createdAt,
          items: { create: items },
        },
      });

      await prisma.payment.create({
        data: {
          orderId: order.id,
          idempotencyKey: `SEED-KEY-${so.orderNumber}`,
          transactionId: `DEMO-SEED-${so.orderNumber}`,
          userId: user.id,
          method: so.paymentMethod,
          scenario: 'SUCCESS',
          status: so.paymentMethod === 'COD' && so.status !== 'DELIVERED' ? 'PENDING' : 'PAID',
          amount: totalAmount,
          currency: 'INR',
          metadata: { simulated: true, seed: true },
          createdAt,
        },
      });
    }
  }

  // Seed sample verified reviews
  const sampleReviews = [
    {
      custIdx: 0,
      prodIdx: 0,
      rating: 5,
      title: 'Exquisite Kanchipuram Silk Sheen!',
      comment:
        'Ordered for Varamahalakshmi puja in Jayanagar—arrived in 2 days neatly cushioned. The maroon silk wrapping is so tight and neat, and the gold zari looks like heirloom jewellery!',
    },
    {
      custIdx: 1,
      prodIdx: 11,
      rating: 5,
      title: 'Dreamy Bridal Stack for My Muhurtham',
      comment:
        'Architha matched my Mysuru wedding saree border down to the exact crimson shade. Lightweight enough to wear comfortably for 10 hours straight!',
    },
    {
      custIdx: 2,
      prodIdx: 33,
      rating: 5,
      title: 'Signature Lavender Everyday Favourite',
      comment:
        'Delivered smoothly to Hubballi. The soft lavender silk bangles feel featherlight at work and get compliments everywhere I go.',
    },
    {
      custIdx: 0,
      prodIdx: 44,
      rating: 5,
      title: 'Stunning Uncut Kundan Detailing',
      comment:
        'The amethyst lavender kadas with gold kundan petals look genuinely handcrafted and regal. Zero snagging on my silk saree pallu.',
    },
  ];

  for (const r of sampleReviews) {
    const user = seededCustomers[r.custIdx].user;
    const prod = seededProducts[r.prodIdx];
    await prisma.review.upsert({
      where: { userId_productId: { userId: user.id, productId: prod.id } },
      update: {},
      create: {
        userId: user.id,
        productId: prod.id,
        rating: r.rating,
        title: r.title,
        comment: r.comment,
        isVerifiedPurchase: true,
        isApproved: true,
      },
    });
    const stats = await prisma.review.aggregate({
      where: { productId: prod.id, isApproved: true },
      _avg: { rating: true },
      _count: { rating: true },
    });
    await prisma.product.update({
      where: { id: prod.id },
      data: {
        ratingAvg: Number((stats._avg.rating || 4.8).toFixed(1)),
        reviewCount: stats._count.rating || 1,
      },
    });
  }

  if (mongoOk && isMongoConnected()) {
    console.log('8. Seeding MongoDB DesignTemplates & Sample Custom Design Requests...');
    for (const tpl of DESIGN_TEMPLATES) {
      await DesignTemplate.findOneAndUpdate({ code: tpl.code }, { $set: tpl }, { upsert: true });
    }

    const existingReqCount = await CustomDesignRequest.countDocuments();
    if (existingReqCount === 0) {
      const cust0 = seededCustomers[0].user;
      const cust1 = seededCustomers[1].user;

      const req1 = await CustomDesignRequest.create({
        requestCode: 'ARC-CUST-2026-1001',
        userId: cust0.id,
        customerName: cust0.name,
        email: cust0.email,
        phone: cust0.phone,
        productCategory: 'Bridal Collection',
        preferredColors: ['Primary Lavender', 'Antique Gold', 'Ivory Pearl'],
        bangleSize: '2.4',
        designDescription:
          'Looking for a 16-bangle reception stack matching my pastel lilac Kanchipuram saree with delicate pearl drop edging and diamond-cut kundan centers.',
        stonePreferences: 'Uncut Gold Kundan',
        beadPreferences: 'Ivory Freshwater Pearls',
        budgetInr: 2800,
        quantity: 1,
        requiredDate: new Date(Date.now() + 25 * 24 * 60 * 60 * 1000),
        referenceImages: ['/images/categories/bridal.jpg'],
        additionalInstructions: 'Please ensure smooth interior lining for sensitive skin.',
        status: 'QUOTATION_SENT',
        quotation: {
          unitPrice: 2450,
          quantity: 1,
          customizationFee: 200,
          estimatedShipping: 0,
          totalAmount: 2650,
          productionDays: 6,
          validUntil: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000),
          notes: 'Includes custom lilac thread dyeing, 16-bangle set with pearl borders, and free Bengaluru delivery.',
          preparedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
          sentAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
        },
        statusHistory: [
          { status: 'SUBMITTED', note: 'Custom design request submitted.', updatedBy: cust0.name, updatedByRole: 'CUSTOMER' },
          { status: 'UNDER_REVIEW', note: 'Reviewed lilac saree shade and kundan availability.', updatedBy: admin.name, updatedByRole: 'ADMIN' },
          { status: 'QUOTATION_SENT', note: 'Quotation of ₹2,650 sent to customer.', updatedBy: admin.name, updatedByRole: 'ADMIN' },
        ],
      });

      await CustomProductionNote.create({
        customRequestId: req1._id,
        stage: 'QUOTATION_SENT',
        artisanAssigned: 'Meenakshi (Master Silk Artisan)',
        note: 'Verified lilac shade #B9A3D6 spool inventory and ivory 2mm pearl chains in Bengaluru studio.',
        materialsUsed: ['Lilac Mulberry Silk Spool #14', '2mm Ivory Pearl Chain', 'Uncut Gold Kundan'],
        qualityCheckPassed: false,
        createdByAdminId: admin.id,
        createdByAdminName: admin.name,
      });

      await CustomDesignRequest.create({
        requestCode: 'ARC-CUST-2026-1002',
        userId: cust1.id,
        customerName: cust1.name,
        email: cust1.email,
        phone: cust1.phone,
        productCategory: 'Festive Collection',
        preferredColors: ['Emerald Green', 'Mustard Gold'],
        bangleSize: '2.6',
        designDescription:
          'Need an 8-bangle festive stack with temple Lakshmi coins and emerald silk wrapping for Dasara in Mysuru.',
        stonePreferences: 'Temple Kemp Stones',
        beadPreferences: 'Gold Seed Beads',
        budgetInr: 1500,
        quantity: 1,
        requiredDate: new Date(Date.now() + 18 * 24 * 60 * 60 * 1000),
        referenceImages: ['/images/categories/traditional.jpg'],
        status: 'UNDER_REVIEW',
        statusHistory: [
          { status: 'SUBMITTED', note: 'Submitted by customer.', updatedBy: cust1.name, updatedByRole: 'CUSTOMER' },
          { status: 'UNDER_REVIEW', note: 'Checking antique temple coin stock.', updatedBy: admin.name, updatedByRole: 'ADMIN' },
        ],
      });
    }
  }

  console.log(`\n✅ ARCHITHA Seed Complete!`);
  console.log(`   - Categories: ${CATEGORIES.length}`);
  console.log(`   - Products:   ${seededProducts.length}`);
  console.log(`   - Zones:      ${KARNATAKA_ZONES.length} (Karnataka ONLY)`);
  console.log(`   - Admin:      admin@archithabangles.in / Admin@Architha2026`);
  console.log(`   - Customer:   ananya.rao@example.com / Customer@123`);

  await Promise.allSettled([disconnectPostgres(), disconnectMongoDB()]);
}

seedAll().catch(async (err) => {
  logger.error('Seeding failed', { message: err.message, stack: err.stack });
  console.error(err);
  await Promise.allSettled([disconnectPostgres(), disconnectMongoDB()]);
  process.exit(1);
});
