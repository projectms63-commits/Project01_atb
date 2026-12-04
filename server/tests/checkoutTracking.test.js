/**
 * ARCHITHA — Phase 10 Complete Checkout, PIN 560045, Demo Payment,
 * Order Tracking, Authorization & Dual-DB Consistency Verification Suite
 */
const assert = require('assert');
const http = require('http');
const crypto = require('crypto');

const app = require('../app');
const { prisma, connectPostgres, disconnectPostgres } = require('../config/postgres');
const { connectMongoDB, disconnectMongoDB } = require('../config/mongodb');
const ProductConfiguration = require('../models/ProductConfiguration');

let server;
let baseUrl;

function request(method, path, { body = null, token = null } = {}) {
  return new Promise((resolve, reject) => {
    const url = new URL(baseUrl + path);
    const payload = body ? JSON.stringify(body) : null;
    const req = http.request(
      {
        hostname: url.hostname,
        port: url.port,
        path: url.pathname + url.search,
        method,
        headers: {
          ...(payload
            ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload) }
            : {}),
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      },
      (res) => {
        let raw = '';
        res.on('data', (chunk) => (raw += chunk));
        res.on('end', () => {
          try {
            resolve({ status: res.statusCode, data: JSON.parse(raw) });
          } catch {
            resolve({ status: res.statusCode, data: raw });
          }
        });
      }
    );
    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

const results = [];
async function test(name, fn) {
  try {
    await fn();
    results.push({ name, passed: true });
    console.log(`  ✓ ${name}`);
  } catch (err) {
    results.push({ name, passed: false, error: err.message });
    console.error(`  ✗ ${name}\n    → ${err.message}`);
  }
}

async function run() {
  console.log('\n🧪 Running Phase 10 Complete Verification Suite (Tests 1–8)...\n');

  assert.strictEqual(await connectPostgres(), true, 'PostgreSQL must connect');
  const mongoOk = await connectMongoDB();
  console.log(`  [DB] PostgreSQL: connected | MongoDB: ${mongoOk ? 'connected' : 'unavailable'}`);

  server = app.listen(0);
  baseUrl = `http://127.0.0.1:${server.address().port}`;

  // Register Customer 1 & Customer 2 + Admin login
  const email1 = `ka.cust1.${Date.now()}@example.com`;
  const email2 = `ka.cust2.${Date.now()}@example.com`;
  const r1 = await request('POST', '/api/auth/register', {
    body: { name: 'Roshni Hegde', email: email1, phone: '9845223344', password: 'Password@123' },
  });
  const r2 = await request('POST', '/api/auth/register', {
    body: { name: 'Sneha Bhat', email: email2, phone: '9845998877', password: 'Password@123' },
  });
  const adm = await request('POST', '/api/auth/login', {
    body: { email: 'admin@archithabangles.in', password: 'Admin@Architha2026' },
  });

  const token1 = r1.data.token;
  const token2 = r2.data.token;
  const adminToken = adm.data.token;

  let addr560045Id = '';
  let upiOrderId = '';
  let codOrderId = '';
  let productId = '';
  let initialStock = 0;
  let customConfigMongoId = '';

  // TEST 1 – ADDRESS VALIDATION & PIN 560045
  await test('TEST 1: PIN 560045 verification, Address CRUD (create/read/edit/default/delete), non-Karnataka, malformed & inactive PIN rejection', async () => {
    // Verify 560045 authoritative postal lookup
    const lookup560045 = await request('GET', '/api/shipping/lookup/560045');
    assert.strictEqual(lookup560045.status, 200);
    assert.strictEqual(lookup560045.data.validPostalLocation, true);
    assert.strictEqual(lookup560045.data.serviceable, true);
    assert.strictEqual(lookup560045.data.city, 'Bengaluru');
    assert.strictEqual(lookup560045.data.district, 'Bengaluru Urban');
    assert.strictEqual(lookup560045.data.state, 'Karnataka');

    // Reject non-Karnataka PIN (Mumbai 400001)
    const nonKa = await request('POST', '/api/shipping/validate', {
      body: { pincode: '400001', state: 'Maharashtra' },
    });
    assert.strictEqual(nonKa.data.serviceable, false);
    assert.strictEqual(nonKa.data.code, 'OUTSIDE_KARNATAKA');

    // Reject malformed PIN
    const malformed = await request('POST', '/api/shipping/validate', {
      body: { pincode: '56A04' },
    });
    assert.strictEqual(malformed.status, 400);

    // Reject unverified invented Karnataka-like PIN (569999)
    const unverified = await request('POST', '/api/shipping/validate', {
      body: { pincode: '569999', state: 'Karnataka' },
    });
    assert.strictEqual(unverified.data.validPostalLocation, false);
    assert.strictEqual(unverified.data.serviceable, false);

    // Test admin deactivation of a valid Karnataka PIN (570004 Mysuru) -> recognized as valid postal location, rejected for delivery
    const pList = await request('GET', '/api/shipping/serviceable-pincodes?includeInactive=true&search=570004', {
      token: adminToken,
    });
    const mysPin = pList.data.pincodes.find((p) => p.pincode === '570004');
    assert.ok(mysPin, 'Expected 570004 in India Post Karnataka dataset');

    const offRes = await request('PATCH', `/api/admin/shipping/pincodes/${mysPin.id}/toggle`, {
      token: adminToken,
      body: { isServiceable: false },
    });
    assert.strictEqual(offRes.status, 200);

    const inactiveCheck = await request('POST', '/api/shipping/validate', {
      body: { pincode: '570004', state: 'Karnataka' },
    });
    assert.strictEqual(inactiveCheck.data.validPostalLocation, true, 'Must still recognize valid Karnataka postal location');
    assert.strictEqual(inactiveCheck.data.serviceable, false);
    assert.strictEqual(inactiveCheck.data.code, 'TEMPORARILY_UNSERVICEABLE');

    // Re-enable 570004 cleanly
    await request('PATCH', `/api/admin/shipping/pincodes/${mysPin.id}/toggle`, {
      token: adminToken,
      body: { isServiceable: true },
    });

    // Save address with PIN 560045 -> HTTP 201
    const saveRes = await request('POST', '/api/auth/addresses', {
      token: token1,
      body: {
        fullName: 'Roshni Hegde',
        phone: '9845223344',
        houseFlat: 'Flat 304, Jasmine Residency',
        street: 'Nagawara Main Road',
        area: 'Arabic College',
        landmark: 'Near Manyata Tech Park',
        pincode: '560045',
        city: 'Bengaluru',
        district: 'Bengaluru Urban',
        state: 'Karnataka',
        country: 'India',
        addressType: 'HOME',
        isDefault: true,
      },
    });
    assert.strictEqual(saveRes.status, 201);
    assert.strictEqual(saveRes.data.address.pincode, '560045');
    assert.strictEqual(saveRes.data.address.addressType, 'HOME');
    addr560045Id = saveRes.data.address.id;

    // Reload addresses
    const list1 = await request('GET', '/api/auth/addresses', { token: token1 });
    assert.strictEqual(list1.status, 200);
    assert.strictEqual(list1.data.addresses.length, 1);

    // Edit address
    const editRes = await request('PUT', `/api/auth/addresses/${addr560045Id}`, {
      token: token1,
      body: {
        fullName: 'Roshni Hegde',
        phone: '9845223344',
        houseFlat: 'Flat 305, Jasmine Residency',
        street: 'Nagawara Main Road',
        area: 'Arabic College',
        pincode: '560045',
        city: 'Bengaluru',
        district: 'Bengaluru Urban',
        state: 'Karnataka',
        addressType: 'WORK',
        isDefault: true,
      },
    });
    assert.strictEqual(editRes.status, 200);
    assert.strictEqual(editRes.data.address.addressType, 'WORK');

    // Add second address & test setDefault + delete
    const second = await request('POST', '/api/auth/addresses', {
      token: token1,
      body: {
        fullName: 'Roshni Hegde',
        phone: '9845223344',
        houseFlat: '14, Palace Road',
        street: 'Chamundi Street',
        area: 'V.V. Mohalla',
        pincode: '570001',
        city: 'Mysuru',
        district: 'Mysuru',
        state: 'Karnataka',
        addressType: 'OTHER',
      },
    });
    assert.strictEqual(second.status, 201);

    const defRes = await request('PATCH', `/api/auth/addresses/${second.data.address.id}/default`, {
      token: token1,
    });
    assert.strictEqual(defRes.status, 200);

    const delRes = await request('DELETE', `/api/auth/addresses/${second.data.address.id}`, {
      token: token1,
    });
    assert.strictEqual(delRes.status, 200);
  });

  // TEST 2, 3, 4 – UPI DEMO PAYMENT, FAILURE, CANCEL, DUPLICATE IDEMPOTENCY & INVENTORY SAFETY
  await test('TEST 2–4: UPI Demo failure/cancel (no order), success, duplicate idempotency & single stock deduction', async () => {
    const prods = await request('GET', '/api/products?productType=READY_MADE&limit=5');
    const prod = prods.data.products.find((p) => p.stockQuantity >= 5);
    assert.ok(prod, 'Need a ready-made product with stock >= 5');
    productId = prod.id;
    initialStock = prod.stockQuantity;

    // Add to cart with customisation so MongoDB ProductConfiguration link is also tested in TEST 8
    const addRes = await request('POST', '/api/cart', {
      token: token1,
      body: {
        productId,
        size: '2.4',
        quantity: 2,
        customization: {
          threadColors: { primary: 'Primary Lavender', secondary: 'Antique Gold', accent: '' },
          bangleSize: '2.4',
          stoneSelection: 'Classic Kundan',
          beadSelection: 'Gold Seed Beads',
          decorativeElements: [],
          designPattern: 'Classic Silk Wrap',
          bangleCount: 4,
        },
      },
    });
    assert.strictEqual(addRes.status, 201);
    customConfigMongoId = addRes.data.cart.items[0].customConfigMongoId || '';

    // TEST 3A: Simulated Failure -> NO order created, NO stock deducted
    const failRes = await request('POST', '/api/payments/simulate', {
      token: token1,
      body: {
        addressId: addr560045Id,
        paymentMethod: 'UPI_SIMULATED',
        scenario: 'FAILURE',
        idempotencyKey: `FAIL-${crypto.randomUUID()}`,
      },
    });
    assert.strictEqual(failRes.status, 200);
    assert.strictEqual(failRes.data.success, false);
    assert.strictEqual(failRes.data.order, null);
    assert.strictEqual(failRes.data.payment.status, 'FAILED');

    // TEST 3B: Simulated Cancel -> NO order created
    const cancelRes = await request('POST', '/api/payments/simulate', {
      token: token1,
      body: {
        addressId: addr560045Id,
        paymentMethod: 'CARD_SIMULATED',
        scenario: 'CANCELLED',
        idempotencyKey: `CAN-${crypto.randomUUID()}`,
      },
    });
    assert.strictEqual(cancelRes.status, 200);
    assert.strictEqual(cancelRes.data.success, false);
    assert.strictEqual(cancelRes.data.payment.status, 'CANCELLED');

    // Verify stock untouched after failed/cancelled attempts
    const stockAfterFail = await prisma.inventory.findFirst({ where: { productId, variantId: null } });
    assert.strictEqual(stockAfterFail.stockQuantity, initialStock);

    // TEST 2: Successful UPI Demo payment
    const idemKey = `UPI-OK-${crypto.randomUUID()}`;
    const ok1 = await request('POST', '/api/payments/simulate', {
      token: token1,
      body: {
        addressId: addr560045Id,
        paymentMethod: 'UPI_SIMULATED',
        scenario: 'SUCCESS',
        idempotencyKey: idemKey,
        demoInput: { upiId: 'roshni.demo@upi' },
      },
    });
    assert.strictEqual(ok1.status, 201);
    assert.strictEqual(ok1.data.success, true);
    assert.strictEqual(ok1.data.payment.status, 'PAID');
    assert.ok(ok1.data.payment.transactionId.startsWith('DEMO-UPI-'));
    assert.strictEqual(ok1.data.order.status, 'CONFIRMED');
    assert.ok(ok1.data.order.statusHistory.length >= 2, 'Must record initial OrderStatusHistory');
    upiOrderId = ok1.data.order.id;

    // TEST 4: Duplicate submission with exact same idempotencyKey -> NO duplicate order, NO double stock deduction
    const ok2 = await request('POST', '/api/payments/simulate', {
      token: token1,
      body: {
        addressId: addr560045Id,
        paymentMethod: 'UPI_SIMULATED',
        scenario: 'SUCCESS',
        idempotencyKey: idemKey,
      },
    });
    assert.strictEqual(ok2.status, 200);
    assert.strictEqual(ok2.data.duplicate, true);
    assert.strictEqual(ok2.data.order.id, upiOrderId);

    const stockAfterSuccess = await prisma.inventory.findFirst({ where: { productId, variantId: null } });
    assert.strictEqual(
      stockAfterSuccess.stockQuantity,
      initialStock - 2,
      'Inventory must be deducted exactly once (2 units)'
    );

    // Verify GET /api/payments/my-payments
    const myPays = await request('GET', '/api/payments/my-payments', { token: token1 });
    assert.strictEqual(myPays.status, 200);
    assert.ok(myPays.data.payments.length >= 3);
  });

  // TEST 5 – CASH ON DELIVERY
  await test('TEST 5: Cash on Delivery sets order CONFIRMED and payment PENDING (never falsely PAID)', async () => {
    await request('POST', '/api/cart', {
      token: token1,
      body: { productId, size: '2.6', quantity: 1 },
    });

    const codRes = await request('POST', '/api/payments/simulate', {
      token: token1,
      body: {
        addressId: addr560045Id,
        paymentMethod: 'COD',
        scenario: 'SUCCESS',
        idempotencyKey: `COD-${crypto.randomUUID()}`,
      },
    });
    assert.strictEqual(codRes.status, 201);
    assert.strictEqual(codRes.data.order.paymentMethod, 'COD');
    assert.strictEqual(codRes.data.order.paymentStatus, 'PENDING');
    assert.strictEqual(codRes.data.order.status, 'CONFIRMED');
    assert.strictEqual(codRes.data.payment.status, 'PENDING');
    codOrderId = codRes.data.order.id;
  });

  // TEST 6 – ORDER TRACKING & ADMIN STATUS HISTORY SYNC
  await test('TEST 6: Admin status progression persists OrderStatusHistory & reflects live on Customer Tracking', async () => {
    const upd1 = await request('PATCH', `/api/admin/orders/${upiOrderId}/status`, {
      token: adminToken,
      body: { status: 'PROCESSING', remarks: 'Silk bangles selected and inspected.' },
    });
    assert.strictEqual(upd1.status, 200);

    const upd2 = await request('PATCH', `/api/admin/orders/${upiOrderId}/status`, {
      token: adminToken,
      body: {
        status: 'SHIPPED',
        dispatchCourier: 'DTDC Karnataka Express',
        trackingNumber: 'DTDC-KA-560045',
        remarks: 'Dispatched from Bengaluru atelier to 560045.',
      },
    });
    assert.strictEqual(upd2.status, 200);

    // Fetch via Customer Tracking endpoint (by ID and by Order Number!)
    const trackById = await request('GET', `/api/orders/${upiOrderId}`, { token: token1 });
    assert.strictEqual(trackById.status, 200);
    assert.strictEqual(trackById.data.order.status, 'SHIPPED');
    assert.strictEqual(trackById.data.order.trackingNumber, 'DTDC-KA-560045');
    const statuses = trackById.data.order.statusHistory.map((h) => h.newStatus);
    assert.ok(statuses.includes('ORDER_PLACED'));
    assert.ok(statuses.includes('CONFIRMED'));
    assert.ok(statuses.includes('PROCESSING'));
    assert.ok(statuses.includes('SHIPPED'));

    const trackByNumber = await request('GET', `/api/orders/${trackById.data.order.orderNumber}`, {
      token: token1,
    });
    assert.strictEqual(trackByNumber.status, 200);
    assert.strictEqual(trackByNumber.data.order.id, upiOrderId);
  });

  // TEST 7 – AUTHORIZATION
  await test('TEST 7: Strict Authorization — Customer 2 cannot view Customer 1 order; Customers cannot hit Admin endpoints', async () => {
    const crossOrder = await request('GET', `/api/orders/${upiOrderId}`, { token: token2 });
    assert.strictEqual(crossOrder.status, 403);

    const custStatusPatch = await request('PATCH', `/api/admin/orders/${upiOrderId}/status`, {
      token: token1,
      body: { status: 'DELIVERED' },
    });
    assert.strictEqual(custStatusPatch.status, 403);

    const custPinAdmin = await request('POST', '/api/admin/shipping/pincodes/bulk-import', {
      token: token1,
      body: { csv: 'pincode,city,district\n560045,Bengaluru,Bengaluru Urban' },
    });
    assert.strictEqual(custPinAdmin.status, 403);
  });

  // TEST 8 – DATABASE CONSISTENCY (PostgreSQL + MongoDB + Bulk CSV + Audit)
  await test('TEST 8: PostgreSQL Order/Payment/Inventory/History/Audit + MongoDB ProductConfiguration linkage', async () => {
    const pgOrder = await prisma.order.findUnique({
      where: { id: upiOrderId },
      include: { items: true, payments: true, statusHistory: true, inventoryMovements: true },
    });
    assert.ok(pgOrder);
    assert.strictEqual(pgOrder.items.length, 1);
    assert.strictEqual(pgOrder.payments.length, 1);
    assert.ok(pgOrder.statusHistory.length >= 4);
    assert.strictEqual(pgOrder.inventoryMovements.length, 1);
    assert.strictEqual(pgOrder.inventoryMovements[0].quantityChange, -2);

    // Admin CSV bulk import + Audit check
    const bulk = await request('POST', '/api/admin/shipping/pincodes/bulk-import', {
      token: adminToken,
      body: {
        csv: 'pincode,city,district,area,deliveryCharge,estimatedDeliveryDays,isServiceable\n560045,Bengaluru,Bengaluru Urban,Arabic College,59,1-2 business days,true\n400001,Mumbai,Mumbai,Fort,99,5 days,true',
      },
    });
    assert.strictEqual(bulk.status, 201);
    assert.strictEqual(bulk.data.updated, 1);
    assert.strictEqual(bulk.data.skipped.length, 1, 'Must skip non-Karnataka PIN 400001 during CSV import');

    const audit = await request('GET', '/api/admin/shipping/audit', { token: adminToken });
    assert.strictEqual(audit.status, 200);
    assert.ok(audit.data.logs.length >= 1);

    if (mongoOk && customConfigMongoId) {
      const mongoCfg = await ProductConfiguration.findById(customConfigMongoId).lean();
      assert.ok(mongoCfg, 'MongoDB ProductConfiguration must exist');
      assert.strictEqual(mongoCfg.linkedOrderId, upiOrderId, 'MongoDB config must be linked to PostgreSQL order');
    }
  });

  const failed = results.filter((r) => !r.passed);
  console.log(`\n══════════════════════════════════════════════════`);
  console.log(`Phase 10 Verification Summary: ${results.length - failed.length}/${results.length} suites passed`);
  console.log(`══════════════════════════════════════════════════\n`);

  server.close();
  await Promise.allSettled([disconnectPostgres(), disconnectMongoDB()]);
  process.exit(failed.length > 0 ? 1 : 0);
}

run().catch(async (err) => {
  console.error('Fatal test error:', err);
  if (server) server.close();
  await Promise.allSettled([disconnectPostgres(), disconnectMongoDB()]);
  process.exit(1);
});
