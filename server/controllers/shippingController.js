const { prisma } = require('../config/postgres');
const { AppError, asyncHandler } = require('../middleware/errorHandler');
const { shippingValidateSchema } = require('../validators/schemas');
const { validateKarnatakaShipping } = require('../services/shippingService');

// POST /api/shipping/validate
const validateShipping = asyncHandler(async (req, res) => {
  const data = shippingValidateSchema.parse({
    pincode: req.body.pincode,
    state: req.body.state,
    subtotal: Number(req.body.subtotal || 0),
  });

  const result = await validateKarnatakaShipping(data);
  res.json({
    success: result.serviceable,
    ...result,
  });
});

// GET /api/shipping/serviceable-pincodes
const getServiceablePincodes = asyncHandler(async (req, res) => {
  const { search, city, district } = req.query;
  const where = {};
  if (!(req.query.includeInactive === 'true' && req.user?.role === 'ADMIN')) {
    where.isActive = true;
  }
  if (city) where.city = { contains: String(city), mode: 'insensitive' };
  if (district) where.district = { contains: String(district), mode: 'insensitive' };
  if (search) {
    const q = String(search).trim();
    where.OR = [
      { pincode: { contains: q } },
      { city: { contains: q, mode: 'insensitive' } },
      { district: { contains: q, mode: 'insensitive' } },
    ];
  }

  const [pincodes, zones] = await Promise.all([
    prisma.serviceablePincode.findMany({
      where,
      include: { zone: true },
      orderBy: [{ city: 'asc' }, { pincode: 'asc' }],
    }),
    prisma.shippingZone.findMany({ orderBy: { baseShippingFee: 'asc' } }),
  ]);

  res.json({
    success: true,
    state: 'Karnataka',
    country: 'India',
    policy: 'ARCHITHA ships exclusively to serviceable PIN codes within Karnataka, India.',
    zones,
    pincodes,
  });
});

// ================= ADMIN SHIPPING MANAGEMENT =================

const getAdminShippingZones = asyncHandler(async (req, res) => {
  const zones = await prisma.shippingZone.findMany({
    include: { _count: { select: { pincodes: true } } },
    orderBy: { baseShippingFee: 'asc' },
  });
  res.json({ success: true, zones });
});

const createShippingZone = asyncHandler(async (req, res) => {
  const { name, baseShippingFee, freeShippingThreshold, estimatedDaysMin, estimatedDaysMax } = req.body;
  if (!name) throw new AppError('Zone name is required.', 400);

  const zone = await prisma.shippingZone.create({
    data: {
      name: String(name).trim(),
      state: 'Karnataka',
      baseShippingFee: parseInt(baseShippingFee, 10) || 79,
      freeShippingThreshold: parseInt(freeShippingThreshold, 10) || 1499,
      estimatedDaysMin: parseInt(estimatedDaysMin, 10) || 2,
      estimatedDaysMax: parseInt(estimatedDaysMax, 10) || 5,
    },
  });
  res.status(201).json({ success: true, message: 'Shipping zone created.', zone });
});

const updateShippingZone = asyncHandler(async (req, res) => {
  const { name, baseShippingFee, freeShippingThreshold, estimatedDaysMin, estimatedDaysMax, isActive } =
    req.body;
  const zone = await prisma.shippingZone.update({
    where: { id: req.params.id },
    data: {
      ...(name ? { name: String(name).trim() } : {}),
      ...(baseShippingFee !== undefined ? { baseShippingFee: parseInt(baseShippingFee, 10) } : {}),
      ...(freeShippingThreshold !== undefined
        ? { freeShippingThreshold: parseInt(freeShippingThreshold, 10) }
        : {}),
      ...(estimatedDaysMin !== undefined ? { estimatedDaysMin: parseInt(estimatedDaysMin, 10) } : {}),
      ...(estimatedDaysMax !== undefined ? { estimatedDaysMax: parseInt(estimatedDaysMax, 10) } : {}),
      ...(isActive !== undefined ? { isActive: Boolean(isActive) } : {}),
    },
  });
  res.json({ success: true, message: 'Shipping zone updated.', zone });
});

const createServiceablePincode = asyncHandler(async (req, res) => {
  const { pincode, city, district, zoneId, shippingFeeOverride, estimatedDaysMin, estimatedDaysMax } =
    req.body;
  const cleanPin = String(pincode || '').trim();
  if (!/^5[6-9]\d{4}$/.test(cleanPin)) {
    throw new AppError(
      'Only valid Karnataka PIN codes (6 digits starting with 56, 57, 58, or 59) can be added.',
      400
    );
  }
  if (!city || !district || !zoneId) {
    throw new AppError('City, district, and shipping zone are required.', 400);
  }

  const record = await prisma.serviceablePincode.create({
    data: {
      pincode: cleanPin,
      city: String(city).trim(),
      district: String(district).trim(),
      state: 'Karnataka',
      zoneId,
      shippingFeeOverride:
        shippingFeeOverride !== undefined && shippingFeeOverride !== '' && shippingFeeOverride !== null
          ? parseInt(shippingFeeOverride, 10)
          : null,
      estimatedDaysMin: estimatedDaysMin ? parseInt(estimatedDaysMin, 10) : null,
      estimatedDaysMax: estimatedDaysMax ? parseInt(estimatedDaysMax, 10) : null,
    },
    include: { zone: true },
  });

  res.status(201).json({ success: true, message: `Karnataka PIN ${cleanPin} added.`, pincode: record });
});

const updateServiceablePincode = asyncHandler(async (req, res) => {
  const { city, district, zoneId, shippingFeeOverride, estimatedDaysMin, estimatedDaysMax, isActive } =
    req.body;
  const record = await prisma.serviceablePincode.update({
    where: { id: req.params.id },
    data: {
      ...(city ? { city: String(city).trim() } : {}),
      ...(district ? { district: String(district).trim() } : {}),
      ...(zoneId ? { zoneId } : {}),
      ...(shippingFeeOverride !== undefined
        ? {
            shippingFeeOverride:
              shippingFeeOverride === '' || shippingFeeOverride === null
                ? null
                : parseInt(shippingFeeOverride, 10),
          }
        : {}),
      ...(estimatedDaysMin !== undefined
        ? { estimatedDaysMin: estimatedDaysMin ? parseInt(estimatedDaysMin, 10) : null }
        : {}),
      ...(estimatedDaysMax !== undefined
        ? { estimatedDaysMax: estimatedDaysMax ? parseInt(estimatedDaysMax, 10) : null }
        : {}),
      ...(isActive !== undefined ? { isActive: Boolean(isActive) } : {}),
    },
    include: { zone: true },
  });
  res.json({ success: true, message: 'Serviceable PIN code updated.', pincode: record });
});

const deleteServiceablePincode = asyncHandler(async (req, res) => {
  await prisma.serviceablePincode.delete({ where: { id: req.params.id } });
  res.json({ success: true, message: 'PIN code removed.' });
});

module.exports = {
  validateShipping,
  getServiceablePincodes,
  getAdminShippingZones,
  createShippingZone,
  updateShippingZone,
  createServiceablePincode,
  updateServiceablePincode,
  deleteServiceablePincode,
};
