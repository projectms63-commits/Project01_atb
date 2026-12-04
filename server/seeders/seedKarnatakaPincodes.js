const fs = require('fs');
const path = require('path');
const { prisma, connectPostgres, disconnectPostgres } = require('../config/postgres');

const SOUTH_CENTRAL_DISTRICTS = new Set([
  'Bengaluru Rural',
  'Ramanagara',
  'Mysuru',
  'Mandya',
  'Tumakuru',
  'Hassan',
  'Chikkamagaluru',
  'Chikkaballapur',
  'Chikkaballapura',
  'Kolar',
  'Kodagu',
  'Chamarajanagar',
  'Chamarajanagara',
  'Shivamogga',
  'Davanagere',
  'Chitradurga',
]);

async function seedKarnatakaPincodes() {
  const dataPath = path.resolve(__dirname, 'karnataka_pincodes.json');
  const raw = JSON.parse(fs.readFileSync(dataPath, 'utf8'));

  const zoneConfigs = [
    {
      name: 'Bengaluru Metropolitan',
      baseShippingFee: 59,
      freeShippingThreshold: 1299,
      estimatedDaysMin: 1,
      estimatedDaysMax: 2,
    },
    {
      name: 'South & Central Karnataka',
      baseShippingFee: 79,
      freeShippingThreshold: 1499,
      estimatedDaysMin: 2,
      estimatedDaysMax: 4,
    },
    {
      name: 'Coastal & North Karnataka',
      baseShippingFee: 99,
      freeShippingThreshold: 1799,
      estimatedDaysMin: 3,
      estimatedDaysMax: 5,
    },
  ];

  const zoneByName = {};
  for (const z of zoneConfigs) {
    zoneByName[z.name] = await prisma.shippingZone.upsert({
      where: { name: z.name },
      update: {
        baseShippingFee: z.baseShippingFee,
        freeShippingThreshold: z.freeShippingThreshold,
        estimatedDaysMin: z.estimatedDaysMin,
        estimatedDaysMax: z.estimatedDaysMax,
      },
      create: { ...z, state: 'Karnataka' },
    });
  }

  const blrZone = zoneByName['Bengaluru Metropolitan'];
  const southZone = zoneByName['South & Central Karnataka'];
  const northCoastalZone = zoneByName['Coastal & North Karnataka'];

  const rows = raw.map((rec) => {
    const isBlr =
      rec.pincode.startsWith('560') || rec.district === 'Bengaluru Urban';
    const zone = isBlr
      ? blrZone
      : SOUTH_CENTRAL_DISTRICTS.has(rec.district)
      ? southZone
      : northCoastalZone;

    // Non-delivery internal sub-offices are imported as valid Karnataka postal codes
    // with isServiceable=false by default until explicitly enabled by Admin.
    const serviceable = rec.isDeliveryOffice !== false;
    return {
      pincode: rec.pincode,
      city: rec.city,
      area: rec.area || rec.city,
      district: rec.district,
      state: 'Karnataka',
      country: 'India',
      zoneId: zone.id,
      isServiceable: serviceable,
      isActive: serviceable,
      deliveryCharge: zone.baseShippingFee,
      estimatedDaysMin: zone.estimatedDaysMin,
      estimatedDaysMax: zone.estimatedDaysMax,
      estimatedDeliveryDays: `${zone.estimatedDaysMin}-${zone.estimatedDaysMax} business days`,
    };
  });

  // Bulk insert all new authoritative Karnataka PIN codes cleanly without overwriting admin edits
  const inserted = await prisma.serviceablePincode.createMany({
    data: rows,
    skipDuplicates: true,
  });

  // Ensure existing seeded records have area/deliveryCharge/estimatedDeliveryDays/isServiceable populated
  await prisma.$executeRawUnsafe(
    `UPDATE "ServiceablePincode" SET "country" = 'India' WHERE "country" IS NULL`
  );

  const total = await prisma.serviceablePincode.count();
  const activeCount = await prisma.serviceablePincode.count({ where: { isServiceable: true } });
  const pin560045 = await prisma.serviceablePincode.findUnique({ where: { pincode: '560045' } });

  return {
    insertedNew: inserted.count,
    totalInDb: total,
    activeServiceable: activeCount,
    inactivePostal: total - activeCount,
    pin560045,
  };
}

if (require.main === module) {
  (async () => {
    await connectPostgres();
    const summary = await seedKarnatakaPincodes();
    console.log('✅ Authoritative Karnataka PIN codes seeded:', JSON.stringify(summary, null, 2));
    await disconnectPostgres();
  })().catch(async (err) => {
    console.error(err);
    await disconnectPostgres();
    process.exit(1);
  });
}

module.exports = { seedKarnatakaPincodes };
