const { prisma } = require('../config/postgres');
const { AppError, asyncHandler } = require('../middleware/errorHandler');
const { shippingValidateSchema } = require('../validators/schemas');
const { validateKarnatakaShipping } = require('../services/shippingService');

async function recordPincodeAudit({ pincodeId, pincode, action, previousValue, newValue, user }) {
  try {
    await prisma.serviceablePincodeAudit.create({
      data: {
        pincodeId: pincodeId || null,
        pincode,
        action,
        previousValue: previousValue || null,
        newValue: newValue || null,
        performedById: user?.id || null,
        performedByName: user?.name || 'Admin',
      },
    });
  } catch {
    // Audit logging must not block primary operation
  }
}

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

// GET /api/shipping/lookup/:pincode (Fast auto-fill lookup for address forms)
const lookupPincode = asyncHandler(async (req, res) => {
  const result = await validateKarnatakaShipping({
    pincode: req.params.pincode,
    subtotal: Number(req.query.subtotal || 0),
  });
  res.json({
    success: result.serviceable,
    ...result,
  });
});

// GET /api/shipping/serviceable-pincodes
const getServiceablePincodes = asyncHandler(async (req, res) => {
  const { search, city, district, status, page = 1, limit = 60 } = req.query;
  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(200, Math.max(1, parseInt(limit, 10) || 60));
  const isAdminView = req.query.includeInactive === 'true' && req.user?.role === 'ADMIN';

  const where = {};
  if (!isAdminView) {
    where.isServiceable = true;
    where.isActive = true;
  } else if (status === 'active') {
    where.isServiceable = true;
    where.isActive = true;
  } else if (status === 'inactive') {
    where.OR = [{ isServiceable: false }, { isActive: false }];
  }

  if (city) where.city = { contains: String(city), mode: 'insensitive' };
  if (district) where.district = { equals: String(district), mode: 'insensitive' };
  if (search) {
    const q = String(search).trim();
    where.AND = [
      ...(where.AND || []),
      {
        OR: [
          { pincode: { contains: q } },
          { city: { contains: q, mode: 'insensitive' } },
          { area: { contains: q, mode: 'insensitive' } },
          { district: { contains: q, mode: 'insensitive' } },
        ],
      },
    ];
  }

  const [total, pincodes, zones, districtGroups, activeCount] = await Promise.all([
    prisma.serviceablePincode.count({ where }),
    prisma.serviceablePincode.findMany({
      where,
      include: { zone: true },
      orderBy: [{ pincode: 'asc' }],
      skip: (pageNum - 1) * limitNum,
      take: limitNum,
    }),
    prisma.shippingZone.findMany({ orderBy: { baseShippingFee: 'asc' } }),
    prisma.serviceablePincode.groupBy({
      by: ['district'],
      _count: { district: true },
      orderBy: { district: 'asc' },
    }),
    prisma.serviceablePincode.count({ where: { isServiceable: true, isActive: true } }),
  ]);

  res.json({
    success: true,
    state: 'Karnataka',
    country: 'India',
    policy: 'ARCHITHA ships exclusively to verified serviceable PIN codes within Karnataka, India.',
    summary: {
      totalMatched: total,
      totalActiveKarnataka: activeCount,
      districtsCount: districtGroups.length,
    },
    districts: districtGroups.map((d) => ({ name: d.district, count: d._count.district })),
    zones,
    pincodes,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.max(1, Math.ceil(total / limitNum)),
    },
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
  const {
    pincode,
    city,
    area,
    district,
    zoneId,
    deliveryCharge,
    shippingFeeOverride,
    estimatedDaysMin,
    estimatedDaysMax,
    estimatedDeliveryDays,
    isServiceable = true,
  } = req.body;
  const cleanPin = String(pincode ?? '').trim();
  if (!/^5[6-9]\d{4}$/.test(cleanPin)) {
    throw new AppError(
      'Only valid Karnataka PIN codes (6 digits starting with 56, 57, 58, or 59) can be added.',
      400
    );
  }
  if (!city || !district || !zoneId) {
    throw new AppError('City, district, and shipping zone are required.', 400);
  }

  const charge =
    deliveryCharge !== undefined && deliveryCharge !== '' && deliveryCharge !== null
      ? parseInt(deliveryCharge, 10)
      : shippingFeeOverride !== undefined && shippingFeeOverride !== '' && shippingFeeOverride !== null
      ? parseInt(shippingFeeOverride, 10)
      : null;

  const activeFlag = Boolean(isServiceable);
  const record = await prisma.serviceablePincode.create({
    data: {
      pincode: cleanPin,
      city: String(city).trim(),
      area: area ? String(area).trim() : String(city).trim(),
      district: String(district).trim(),
      state: 'Karnataka',
      country: 'India',
      zoneId,
      isServiceable: activeFlag,
      isActive: activeFlag,
      deliveryCharge: charge,
      shippingFeeOverride: charge,
      estimatedDaysMin: estimatedDaysMin ? parseInt(estimatedDaysMin, 10) : null,
      estimatedDaysMax: estimatedDaysMax ? parseInt(estimatedDaysMax, 10) : null,
      estimatedDeliveryDays: estimatedDeliveryDays ? String(estimatedDeliveryDays).trim() : null,
    },
    include: { zone: true },
  });

  await recordPincodeAudit({
    pincodeId: record.id,
    pincode: record.pincode,
    action: 'CREATED',
    newValue: { city: record.city, district: record.district, isServiceable: record.isServiceable, deliveryCharge: record.deliveryCharge },
    user: req.user,
  });

  res.status(201).json({ success: true, message: `Karnataka PIN ${cleanPin} added.`, pincode: record });
});

const updateServiceablePincode = asyncHandler(async (req, res) => {
  const existing = await prisma.serviceablePincode.findUnique({ where: { id: req.params.id } });
  if (!existing) throw new AppError('PIN code record not found.', 404);

  const {
    city,
    area,
    district,
    zoneId,
    deliveryCharge,
    shippingFeeOverride,
    estimatedDaysMin,
    estimatedDaysMax,
    estimatedDeliveryDays,
    isServiceable,
    isActive,
  } = req.body;

  const nextCharge =
    deliveryCharge !== undefined
      ? deliveryCharge === '' || deliveryCharge === null
        ? null
        : parseInt(deliveryCharge, 10)
      : shippingFeeOverride !== undefined
      ? shippingFeeOverride === '' || shippingFeeOverride === null
        ? null
        : parseInt(shippingFeeOverride, 10)
      : undefined;

  const nextActive =
    isServiceable !== undefined
      ? Boolean(isServiceable)
      : isActive !== undefined
      ? Boolean(isActive)
      : undefined;

  const record = await prisma.serviceablePincode.update({
    where: { id: existing.id },
    data: {
      ...(city ? { city: String(city).trim() } : {}),
      ...(area !== undefined ? { area: String(area).trim() } : {}),
      ...(district ? { district: String(district).trim() } : {}),
      ...(zoneId ? { zoneId } : {}),
      ...(nextCharge !== undefined ? { deliveryCharge: nextCharge, shippingFeeOverride: nextCharge } : {}),
      ...(estimatedDaysMin !== undefined
        ? { estimatedDaysMin: estimatedDaysMin ? parseInt(estimatedDaysMin, 10) : null }
        : {}),
      ...(estimatedDaysMax !== undefined
        ? { estimatedDaysMax: estimatedDaysMax ? parseInt(estimatedDaysMax, 10) : null }
        : {}),
      ...(estimatedDeliveryDays !== undefined
        ? { estimatedDeliveryDays: estimatedDeliveryDays ? String(estimatedDeliveryDays).trim() : null }
        : {}),
      ...(nextActive !== undefined ? { isServiceable: nextActive, isActive: nextActive } : {}),
    },
    include: { zone: true },
  });

  await recordPincodeAudit({
    pincodeId: record.id,
    pincode: record.pincode,
    action: 'UPDATED',
    previousValue: {
      city: existing.city,
      district: existing.district,
      isServiceable: existing.isServiceable,
      deliveryCharge: existing.deliveryCharge,
      estimatedDeliveryDays: existing.estimatedDeliveryDays,
    },
    newValue: {
      city: record.city,
      district: record.district,
      isServiceable: record.isServiceable,
      deliveryCharge: record.deliveryCharge,
      estimatedDeliveryDays: record.estimatedDeliveryDays,
    },
    user: req.user,
  });

  res.json({ success: true, message: `PIN code ${record.pincode} updated.`, pincode: record });
});

const toggleServiceablePincode = asyncHandler(async (req, res) => {
  const existing = await prisma.serviceablePincode.findUnique({ where: { id: req.params.id } });
  if (!existing) throw new AppError('PIN code record not found.', 404);

  const next = req.body.isServiceable !== undefined ? Boolean(req.body.isServiceable) : !existing.isServiceable;
  const record = await prisma.serviceablePincode.update({
    where: { id: existing.id },
    data: { isServiceable: next, isActive: next },
    include: { zone: true },
  });

  await recordPincodeAudit({
    pincodeId: record.id,
    pincode: record.pincode,
    action: next ? 'ACTIVATED' : 'DEACTIVATED',
    previousValue: { isServiceable: existing.isServiceable },
    newValue: { isServiceable: next },
    user: req.user,
  });

  res.json({
    success: true,
    message: `PIN code ${record.pincode} (${record.city}) is now ${next ? 'ACTIVE' : 'INACTIVE'}.`,
    pincode: record,
  });
});

// POST /api/admin/shipping/pincodes/bulk-import (CSV text bulk import)
const bulkImportPincodes = asyncHandler(async (req, res) => {
  const csvText = String(req.body.csv || '').trim();
  const defaultZoneId = req.body.zoneId;
  if (!csvText) {
    throw new AppError('CSV content is required (columns: pincode,city,district,area,deliveryCharge,estimatedDeliveryDays,isServiceable).', 400);
  }

  const zones = await prisma.shippingZone.findMany();
  const fallbackZone = zones.find((z) => z.id === defaultZoneId) || zones[0];
  if (!fallbackZone) throw new AppError('Create at least one Karnataka shipping zone first.', 400);
  const blrZone = zones.find((z) => z.name.toLowerCase().includes('bengaluru')) || fallbackZone;

  const lines = csvText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  let imported = 0;
  let updated = 0;
  const skipped = [];

  for (let i = 0; i < lines.length; i++) {
    const cols = lines[i].split(',').map((c) => c.trim().replace(/^"|"$/g, ''));
    if (i === 0 && cols[0].toLowerCase() === 'pincode') continue;

    const [pin, city, district, area, chargeRaw, estDays, activeRaw] = cols;
    if (!/^5[6-9]\d{4}$/.test(pin || '')) {
      skipped.push({ line: i + 1, pincode: pin, reason: 'Not a valid 6-digit Karnataka PIN (56-59xxxx)' });
      continue;
    }
    if (!city || !district) {
      skipped.push({ line: i + 1, pincode: pin, reason: 'City and district are required' });
      continue;
    }

    const zone = pin.startsWith('560') ? blrZone : fallbackZone;
    const charge = chargeRaw && !Number.isNaN(parseInt(chargeRaw, 10)) ? parseInt(chargeRaw, 10) : zone.baseShippingFee;
    const isServiceable = activeRaw ? !['false', '0', 'no', 'inactive'].includes(activeRaw.toLowerCase()) : true;

    const existing = await prisma.serviceablePincode.findUnique({ where: { pincode: pin } });
    if (existing) {
      await prisma.serviceablePincode.update({
        where: { pincode: pin },
        data: {
          city,
          district,
          area: area || existing.area || city,
          deliveryCharge: charge,
          shippingFeeOverride: charge,
          estimatedDeliveryDays: estDays || existing.estimatedDeliveryDays,
          isServiceable,
          isActive: isServiceable,
        },
      });
      updated++;
    } else {
      await prisma.serviceablePincode.create({
        data: {
          pincode: pin,
          city,
          area: area || city,
          district,
          state: 'Karnataka',
          country: 'India',
          zoneId: zone.id,
          deliveryCharge: charge,
          shippingFeeOverride: charge,
          estimatedDeliveryDays: estDays || `${zone.estimatedDaysMin}-${zone.estimatedDaysMax} business days`,
          isServiceable,
          isActive: isServiceable,
        },
      });
      imported++;
    }
  }

  await recordPincodeAudit({
    pincode: 'BULK_CSV',
    action: 'BULK_IMPORT',
    newValue: { imported, updated, skippedCount: skipped.length },
    user: req.user,
  });

  res.status(201).json({
    success: true,
    message: `Bulk import complete: ${imported} added, ${updated} updated, ${skipped.length} skipped.`,
    imported,
    updated,
    skipped,
  });
});

const getPincodeAuditLogs = asyncHandler(async (req, res) => {
  const logs = await prisma.serviceablePincodeAudit.findMany({
    orderBy: { createdAt: 'desc' },
    take: 50,
  });
  res.json({ success: true, logs });
});

const deleteServiceablePincode = asyncHandler(async (req, res) => {
  const existing = await prisma.serviceablePincode.findUnique({ where: { id: req.params.id } });
  if (!existing) throw new AppError('PIN code record not found.', 404);
  await prisma.serviceablePincode.delete({ where: { id: existing.id } });
  await recordPincodeAudit({
    pincode: existing.pincode,
    action: 'DELETED',
    previousValue: { city: existing.city, district: existing.district },
    user: req.user,
  });
  res.json({ success: true, message: `PIN code ${existing.pincode} removed.` });
});

module.exports = {
  validateShipping,
  lookupPincode,
  getServiceablePincodes,
  getAdminShippingZones,
  createShippingZone,
  updateShippingZone,
  createServiceablePincode,
  updateServiceablePincode,
  toggleServiceablePincode,
  bulkImportPincodes,
  getPincodeAuditLogs,
  deleteServiceablePincode,
};
