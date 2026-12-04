const { prisma } = require('../config/postgres');
const { AppError } = require('../middleware/errorHandler');

function normalizeState(state) {
  return String(state || '').trim().toLowerCase();
}

/**
 * Strictly validates Karnataka-only delivery eligibility on the backend.
 * Never trusts frontend state selection alone.
 */
async function validateKarnatakaShipping({ pincode, state, subtotal = 0 }) {
  const cleanPin = String(pincode || '').trim();
  if (!/^\d{6}$/.test(cleanPin)) {
    return {
      serviceable: false,
      code: 'INVALID_PINCODE',
      message: 'Please enter a valid 6-digit Indian PIN code.',
    };
  }

  if (state && normalizeState(state) !== 'karnataka') {
    return {
      serviceable: false,
      code: 'OUTSIDE_KARNATAKA',
      message:
        'ARCHITHA ships exclusively within Karnataka, India. Delivery outside Karnataka is currently unavailable.',
    };
  }

  // Karnataka PIN codes begin with 56, 57, 58, or 59, and must exist in our configurable serviceable list
  const record = await prisma.serviceablePincode.findUnique({
    where: { pincode: cleanPin },
    include: { zone: true },
  });

  if (!record || !record.isActive || !record.zone || !record.zone.isActive) {
    const isKarnatakaRange = /^5[6-9]\d{4}$/.test(cleanPin);
    return {
      serviceable: false,
      code: isKarnatakaRange ? 'PINCODE_NOT_SERVICEABLE' : 'OUTSIDE_KARNATAKA',
      message: isKarnatakaRange
        ? `PIN code ${cleanPin} is not yet in our active Karnataka serviceable list. Please contact +91 9035023606 for assistance.`
        : `PIN code ${cleanPin} is outside Karnataka, India. ARCHITHA delivers strictly to serviceable PIN codes within Karnataka only.`,
    };
  }

  if (normalizeState(record.state) !== 'karnataka' || normalizeState(record.zone.state) !== 'karnataka') {
    return {
      serviceable: false,
      code: 'OUTSIDE_KARNATAKA',
      message: 'Delivery is restricted strictly to Karnataka, India.',
    };
  }

  const baseFee =
    record.shippingFeeOverride !== null && record.shippingFeeOverride !== undefined
      ? record.shippingFeeOverride
      : record.zone.baseShippingFee;
  const freeThreshold = record.zone.freeShippingThreshold;
  const qualifiesFree = subtotal >= freeThreshold;
  const shippingFee = qualifiesFree ? 0 : baseFee;

  const estMin = record.estimatedDaysMin ?? record.zone.estimatedDaysMin;
  const estMax = record.estimatedDaysMax ?? record.zone.estimatedDaysMax;

  return {
    serviceable: true,
    pincode: record.pincode,
    city: record.city,
    district: record.district,
    state: 'Karnataka',
    country: 'India',
    zoneName: record.zone.name,
    baseShippingFee: baseFee,
    shippingFee,
    freeShippingThreshold: freeThreshold,
    qualifiesForFreeShipping: qualifiesFree,
    amountForFreeShipping: qualifiesFree ? 0 : Math.max(0, freeThreshold - subtotal),
    estimatedDaysMin: estMin,
    estimatedDaysMax: estMax,
    estimatedDeliveryText: `Estimated ${estMin}–${estMax} business days across ${record.city}, Karnataka (indicative estimate, not a guaranteed SLA).`,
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
    throw new AppError(result.message, 400);
  }
  return result;
}

module.exports = {
  validateKarnatakaShipping,
  assertKarnatakaAddressOrThrow,
};
