const { prisma } = require('../config/postgres');
const { AppError } = require('../middleware/errorHandler');

function normalizeState(state) {
  return String(state || '').trim().toLowerCase();
}

/**
 * Strictly validates Karnataka-only delivery eligibility on the backend.
 * Explicitly separates:
 *   1. Postal location verification (authoritative India Post Karnataka dataset in PostgreSQL)
 *   2. Business delivery serviceability (admin-configurable isServiceable / isActive flag)
 * Never trusts frontend state selection alone and never accepts unverified PIN codes.
 */
async function validateKarnatakaShipping({ pincode, state, subtotal = 0 }) {
  const cleanPin = String(pincode ?? '').trim();
  if (!/^\d{6}$/.test(cleanPin)) {
    return {
      validPostalLocation: false,
      serviceable: false,
      code: 'INVALID_PINCODE',
      message: 'Please enter a valid 6-digit Indian PIN code.',
    };
  }

  // Reject explicit non-Karnataka state immediately
  if (state && normalizeState(state) !== 'karnataka') {
    return {
      validPostalLocation: false,
      serviceable: false,
      code: 'OUTSIDE_KARNATAKA',
      message:
        'ARCHITHA ships exclusively within Karnataka, India. Delivery outside Karnataka is not available.',
    };
  }

  // Step 1: Authoritative Karnataka postal location lookup in PostgreSQL
  const record = await prisma.serviceablePincode.findUnique({
    where: { pincode: cleanPin },
    include: { zone: true },
  });

  if (!record) {
    const looksKarnatakaRange = /^5[6-9]\d{4}$/.test(cleanPin);
    return {
      validPostalLocation: false,
      serviceable: false,
      code: looksKarnatakaRange ? 'UNVERIFIED_PINCODE' : 'OUTSIDE_KARNATAKA',
      message: looksKarnatakaRange
        ? `PIN code ${cleanPin} could not be verified as a valid India Post Karnataka delivery PIN code. Please double-check your PIN code or contact +91 9035023606.`
        : `PIN code ${cleanPin} belongs outside Karnataka, India. ARCHITHA delivers strictly to verified serviceable PIN codes within Karnataka only.`,
    };
  }

  if (
    normalizeState(record.state) !== 'karnataka' ||
    !record.zone ||
    normalizeState(record.zone.state) !== 'karnataka'
  ) {
    return {
      validPostalLocation: false,
      serviceable: false,
      code: 'OUTSIDE_KARNATAKA',
      message: 'Delivery is restricted strictly to Karnataka, India.',
    };
  }

  // Step 2: Separate business serviceability check (admin-controlled toggle)
  const isEnabled = Boolean(record.isServiceable && record.isActive && record.zone.isActive);
  if (!isEnabled) {
    return {
      validPostalLocation: true,
      serviceable: false,
      code: 'TEMPORARILY_UNSERVICEABLE',
      pincode: record.pincode,
      city: record.city,
      area: record.area || '',
      district: record.district,
      state: 'Karnataka',
      country: record.country || 'India',
      message: `PIN code ${cleanPin} (${record.city}, ${record.district}, Karnataka) is a verified Karnataka postal code, but delivery to this PIN code is currently disabled in our studio configuration. Please contact +91 9035023606 for assistance.`,
    };
  }

  const baseFee =
    record.deliveryCharge !== null && record.deliveryCharge !== undefined
      ? record.deliveryCharge
      : record.shippingFeeOverride !== null && record.shippingFeeOverride !== undefined
      ? record.shippingFeeOverride
      : record.zone.baseShippingFee;

  const freeThreshold = record.zone.freeShippingThreshold;
  const qualifiesFree = subtotal >= freeThreshold;
  const shippingFee = qualifiesFree ? 0 : baseFee;

  const estMin = record.estimatedDaysMin ?? record.zone.estimatedDaysMin;
  const estMax = record.estimatedDaysMax ?? record.zone.estimatedDaysMax;
  const estimatedDeliveryDays =
    record.estimatedDeliveryDays || `${estMin}-${estMax} business days`;

  return {
    validPostalLocation: true,
    serviceable: true,
    code: 'SERVICEABLE',
    pincode: record.pincode,
    city: record.city,
    area: record.area || '',
    district: record.district,
    state: 'Karnataka',
    country: record.country || 'India',
    zoneName: record.zone.name,
    deliveryCharge: baseFee,
    baseShippingFee: baseFee,
    shippingFee,
    freeShippingThreshold: freeThreshold,
    qualifiesForFreeShipping: qualifiesFree,
    amountForFreeShipping: qualifiesFree ? 0 : Math.max(0, freeThreshold - subtotal),
    estimatedDaysMin: estMin,
    estimatedDaysMax: estMax,
    estimatedDeliveryDays,
    estimatedDeliveryText: `Estimated ${estimatedDeliveryDays} across ${record.city}, ${record.district}, Karnataka (indicative estimate, not a guaranteed SLA).`,
  };
}

async function assertKarnatakaAddressOrThrow(address, subtotal = 0) {
  if (!address) {
    throw new AppError('A valid Karnataka delivery address is required.', 400);
  }
  if (normalizeState(address.state) !== 'karnataka') {
    throw new AppError(
      'Delivery outside Karnataka is not permitted. ARCHITHA ships exclusively within Karnataka, India.',
      400
    );
  }
  const result = await validateKarnatakaShipping({
    pincode: address.pincode,
    state: address.state,
    subtotal,
  });
  if (!result.serviceable) {
    throw new AppError(result.message, 400, { code: result.code, shippingInfo: result });
  }
  return result;
}

module.exports = {
  validateKarnatakaShipping,
  assertKarnatakaAddressOrThrow,
};
