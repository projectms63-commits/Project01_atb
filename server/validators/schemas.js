const { z } = require('zod');

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
  email: z.string().trim().email('Please provide a valid email address').toLowerCase(),
  phone: z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number')
    .optional()
    .or(z.literal('')),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(72),
});

const loginSchema = z.object({
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(1, 'Password is required'),
});

const addressSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name must be at least 2 characters').max(80),
  phone: z
    .union([z.string(), z.number()])
    .transform((v) => String(v).trim())
    .refine((v) => /^[6-9]\d{9}$/.test(v), 'Enter a valid 10-digit Indian mobile number'),
  houseFlat: z.string().trim().min(1, 'House/Flat number is required').max(120),
  street: z.string().trim().min(2, 'Street is required').max(160),
  area: z.string().trim().min(2, 'Area/Locality is required').max(120),
  landmark: z.string().trim().max(120).optional().or(z.literal('')).default(''),
  city: z.string().trim().min(2, 'City is required').max(80),
  district: z.string().trim().min(2, 'District is required').max(80),
  state: z.string().trim().min(2).max(60).default('Karnataka'),
  country: z.string().trim().default('India'),
  pincode: z
    .union([z.string(), z.number()])
    .transform((v) => String(v).trim())
    .refine((v) => /^\d{6}$/.test(v), 'PIN code must be exactly 6 digits'),
  addressType: z.enum(['HOME', 'WORK', 'OTHER']).optional().default('HOME'),
  isDefault: z.boolean().optional().default(false),
});

const shippingValidateSchema = z.object({
  pincode: z
    .union([z.string(), z.number()])
    .transform((v) => String(v).trim())
    .refine((v) => /^\d{6}$/.test(v), 'PIN code must be exactly 6 digits'),
  state: z.string().trim().optional(),
  subtotal: z.number().min(0).optional().default(0),
});

const addToCartSchema = z.object({
  productId: z.string().uuid('Invalid product ID'),
  variantId: z.string().uuid().optional().nullable(),
  size: z.string().trim().min(1).max(24).default('2.4'),
  quantity: z.number().int().min(1).max(20).default(1),
  customization: z
    .object({
      threadColors: z.object({
        primary: z.string().min(1),
        secondary: z.string().optional().default(''),
        accent: z.string().optional().default(''),
      }),
      bangleSize: z.string().min(1),
      customMeasurementMm: z.number().min(45).max(85).nullable().optional(),
      stoneSelection: z.string().optional().default('None'),
      beadSelection: z.string().optional().default('Gold Seed Beads'),
      decorativeElements: z.array(z.string()).optional().default([]),
      designPattern: z.string().optional().default('Classic Silk Wrap'),
      bangleCount: z.number().int().min(1).max(48).optional().default(4),
      preferredCombination: z.string().optional().default(''),
      personalizedInstructions: z.string().max(1000).optional().default(''),
      referenceImageUrl: z.string().optional().default(''),
    })
    .optional()
    .nullable(),
});

const updateCartItemSchema = z.object({
  quantity: z.number().int().min(1).max(20).optional(),
  size: z.string().trim().min(1).max(24).optional(),
});

const simulatePaymentSchema = z.object({
  addressId: z.string().uuid().optional(),
  address: addressSchema.optional(),
  paymentMethod: z.enum(['UPI_SIMULATED', 'CARD_SIMULATED', 'COD']),
  scenario: z.enum(['SUCCESS', 'FAILURE', 'CANCELLED']).default('SUCCESS'),
  idempotencyKey: z.string().trim().min(8).max(120),
  couponCode: z.string().trim().max(40).optional().nullable(),
  demoInput: z
    .object({
      upiId: z.string().max(80).optional(),
      demoCardLabel: z.string().max(80).optional(),
    })
    .optional(),
  customRequestId: z.string().optional().nullable(),
  notes: z.string().max(500).optional().default(''),
});

const customDesignRequestSchema = z.object({
  customerName: z.string().trim().min(2).max(80),
  email: z.string().trim().email().toLowerCase(),
  phone: z.string().trim().regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number'),
  productCategory: z.string().trim().min(2).max(100),
  preferredColors: z.array(z.string().trim().min(1)).min(1, 'Select at least one preferred colour'),
  bangleSize: z.string().trim().min(1).max(30),
  customMeasurementMm: z.number().min(45).max(85).nullable().optional(),
  designDescription: z.string().trim().min(10, 'Please describe your desired design in at least 10 characters').max(2500),
  stonePreferences: z.string().max(400).optional().default(''),
  beadPreferences: z.string().max(400).optional().default(''),
  budgetInr: z.number().min(200, 'Minimum custom budget is ₹200').max(100000),
  quantity: z.number().int().min(1).max(100).default(1),
  requiredDate: z.string().optional().nullable(),
  referenceImages: z.array(z.string()).optional().default([]),
  additionalInstructions: z.string().max(1500).optional().default(''),
});

const reviewSchema = z.object({
  rating: z.number().int().min(1).max(5),
  title: z.string().trim().max(120).optional().default(''),
  comment: z.string().trim().min(5, 'Review must be at least 5 characters').max(1200),
});

const productAdminSchema = z.object({
  name: z.string().trim().min(2).max(140),
  sku: z.string().trim().min(2).max(40),
  categoryId: z.string().uuid(),
  description: z.string().trim().min(10).max(3000),
  shortDescription: z.string().trim().max(300).optional().default(''),
  price: z.number().int().min(50),
  discountPrice: z.number().int().min(0).nullable().optional(),
  images: z.array(z.string()).min(1, 'At least one product image is required'),
  productType: z.enum(['READY_MADE', 'MADE_TO_ORDER', 'CUSTOMISED']).default('READY_MADE'),
  threadColors: z.array(z.string()).default([]),
  materials: z.array(z.string()).default(['Mulberry Silk Thread']),
  stoneDetails: z.string().max(300).optional().nullable(),
  availableSizes: z.array(z.string()).default(['2.2', '2.4', '2.6', '2.8', '2.10']),
  isCustomizable: z.boolean().default(false),
  productionDays: z.number().int().min(1).max(45).default(3),
  isFeatured: z.boolean().default(false),
  isBestSeller: z.boolean().default(false),
  isActive: z.boolean().default(true),
  tags: z.array(z.string()).default([]),
  stockQuantity: z.number().int().min(0).default(15),
  lowStockThreshold: z.number().int().min(1).default(5),
  designSpec: z
    .object({
      silkGrade: z.string().optional(),
      baseMaterial: z.string().optional(),
      wrappingTechnique: z.string().optional(),
      embellishmentDetails: z.string().optional(),
      craftsmanshipHours: z.number().optional(),
      artisanNotes: z.string().optional(),
      careInstructions: z.array(z.string()).optional(),
    })
    .optional(),
});

module.exports = {
  registerSchema,
  loginSchema,
  addressSchema,
  shippingValidateSchema,
  addToCartSchema,
  updateCartItemSchema,
  simulatePaymentSchema,
  customDesignRequestSchema,
  reviewSchema,
  productAdminSchema,
};
