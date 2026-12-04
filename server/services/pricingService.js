const { prisma } = require('../config/postgres');
const { AppError } = require('../middleware/errorHandler');

const EXTRA_STONE_PRICING = {
  None: 0,
  'Classic Kundan': 120,
  'Uncut Gold Kundan': 180,
  'Ruby & Emerald Kundan': 220,
  'Zircon Sparkle Line': 160,
  'Temple Kemp Stones': 240,
};

const EXTRA_BEAD_PRICING = {
  None: 0,
  'Gold Seed Beads': 40,
  'Ivory Freshwater Pearls': 120,
  'Antique Brass Ghungroo': 150,
  'Gold Ball Chain Trim': 90,
};

const EXTRA_DECORATION_PRICING = {
  'Temple Coin Charms': 140,
  'Jasmine Floral Motif': 100,
  'Peacock Filigree Accent': 180,
  'Zari Criss-Cross Weave': 80,
  'Bridal Hanging Jhumki': 220,
};

const EXTRA_PATTERN_PRICING = {
  'Classic Silk Wrap': 0,
  'Diagonal Zari Weave': 60,
  'Kundan Floral Cluster': 120,
  'Temple Arch Border': 150,
  'Dual-Tone Ombre Wrap': 90,
};

/**
 * Authoritative server-side calculation for customization add-on fees.
 */
function calculateCustomizationExtraPrice(customization) {
  if (!customization) return 0;
  let extra = 0;
  extra += EXTRA_STONE_PRICING[customization.stoneSelection] || 0;
  extra += EXTRA_BEAD_PRICING[customization.beadSelection] || 0;
  extra += EXTRA_PATTERN_PRICING[customization.designPattern] || 0;
  if (Array.isArray(customization.decorativeElements)) {
    for (const el of customization.decorativeElements) {
      extra += EXTRA_DECORATION_PRICING[el] || 0;
    }
  }
  const count = Number(customization.bangleCount) || 4;
  if (count > 4) {
    extra += Math.min(count - 4, 44) * 55;
  }
  if (customization.bangleSize === 'CUSTOM' && customization.customMeasurementMm) {
    extra += 50; // Custom precision sizing craft charge
  }
  return extra;
}

function getEffectiveProductPrice(product, variant = null) {
  if (variant && variant.priceOverride !== null && variant.priceOverride !== undefined) {
    return variant.priceOverride;
  }
  if (product.discountPrice !== null && product.discountPrice !== undefined && product.discountPrice > 0) {
    return product.discountPrice;
  }
  return product.price;
}

async function evaluateCoupon(couponCode, subtotal) {
  if (!couponCode) return { coupon: null, discountAmount: 0 };
  const clean = String(couponCode).trim().toUpperCase();
  if (!clean) return { coupon: null, discountAmount: 0 };

  const coupon = await prisma.coupon.findUnique({ where: { code: clean } });
  if (!coupon || !coupon.isActive) {
    throw new AppError(`Coupon "${clean}" is invalid or inactive.`, 400);
  }
  const now = new Date();
  if (now < coupon.validFrom || now > coupon.validUntil) {
    throw new AppError(`Coupon "${clean}" has expired or is not yet active.`, 400);
  }
  if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) {
    throw new AppError(`Coupon "${clean}" has reached its usage limit.`, 400);
  }
  if (subtotal < coupon.minOrderAmount) {
    throw new AppError(
      `Coupon "${clean}" requires a minimum order of ₹${coupon.minOrderAmount}.`,
      400
    );
  }

  let discountAmount = 0;
  if (coupon.discountType === 'PERCENTAGE') {
    discountAmount = Math.round((subtotal * coupon.discountValue) / 100);
    if (coupon.maxDiscountAmount !== null && discountAmount > coupon.maxDiscountAmount) {
      discountAmount = coupon.maxDiscountAmount;
    }
  } else {
    discountAmount = Math.min(coupon.discountValue, subtotal);
  }

  return { coupon, discountAmount };
}

async function calculateCartTotals(cartItems, { couponCode = null, shippingFee = 0 } = {}) {
  const settings = await prisma.storeSettings.findUnique({ where: { id: 'default' } });
  const taxRatePercent = settings?.taxRatePercent || 0;

  let subtotal = 0;
  const computedItems = cartItems.map((item) => {
    const unitPrice = getEffectiveProductPrice(item.product, item.variant);
    const extraPrice = item.extraPrice || 0;
    const lineTotal = (unitPrice + extraPrice) * item.quantity;
    subtotal += lineTotal;
    return {
      ...item,
      unitPrice,
      extraPrice,
      lineTotal,
    };
  });

  let discountAmount = 0;
  let appliedCoupon = null;
  if (couponCode) {
    const res = await evaluateCoupon(couponCode, subtotal);
    appliedCoupon = res.coupon;
    discountAmount = res.discountAmount;
  }

  const taxableAmount = Math.max(0, subtotal - discountAmount);
  const taxAmount = Math.round((taxableAmount * taxRatePercent) / 100);
  const totalAmount = taxableAmount + taxAmount + shippingFee;

  return {
    items: computedItems,
    subtotal,
    discountAmount,
    appliedCoupon,
    shippingFee,
    taxRatePercent,
    taxAmount,
    totalAmount,
  };
}

module.exports = {
  EXTRA_STONE_PRICING,
  EXTRA_BEAD_PRICING,
  EXTRA_DECORATION_PRICING,
  EXTRA_PATTERN_PRICING,
  calculateCustomizationExtraPrice,
  getEffectiveProductPrice,
  evaluateCoupon,
  calculateCartTotals,
};
