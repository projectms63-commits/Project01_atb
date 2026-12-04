# ARCHITHA Testing & Verification Guide

## 1. Automated Integration Test Suite (`server/tests/integration.test.js`)

Covers all 27 end-to-end backend workflows plus security RBAC, idempotency, Karnataka-only enforcement, and dual-database degradation:

| # | Workflow Verified |
|---|---|
| 0 | Independent PostgreSQL & MongoDB connectivity + `/api/health` |
| 1–2 | Customer registration (bcrypt + JWT) & login |
| 3 | Six primary ARCHITHA categories verification |
| 4–5 | 66 seeded products, search, category, size, craft type & sort filters |
| 6–7, 9 | Product details (PG + MongoDB spec), interactive customisation saved to MongoDB `ProductConfigurations`, server-side extra price added to PostgreSQL `Cart` |
| 8 | Add & fetch Wishlist items |
| 10 | Update cart quantities & apply coupon (`ARCHITHA10`) |
| 11 | Serviceable Karnataka PIN codes beyond Bengaluru (Mysuru `570001`, Mangaluru `575001`) + free shipping threshold |
| 12 | Strict rejection of non-Karnataka states & spoofed PIN codes (Mumbai `400001`, Chennai `600040`) |
| 13–14 | Simulated Payment Gateway (`FAILURE` creates no order; `SUCCESS` creates authoritative PG order, deducts stock, logs `InventoryMovement`; duplicate `idempotencyKey` prevents duplicate orders) |
| 15 | Customer order history |
| 16–17, 25 | Custom Design Request submission (MongoDB), Admin quotation preparation/sending, internal production note, Customer approval, conversion into PostgreSQL Order |
| 18 | Admin login & RBAC verification (customer receives HTTP `403` on `/api/admin/*`) |
| 19–21 | Admin Product CRUD (Create, Edit, Delete) |
| 22 | Admin Category CRUD |
| 23 | Admin Inventory fetch & stock update |
| 24 | Admin Order status & dispatch tracking update |
| 26 | Admin Dashboard KPIs & Recharts Analytics endpoints |
| 27 | Admin Karnataka Shipping PIN management (rejects non-Karnataka PIN `110001`, adds/deletes Karnataka PIN) |
| DG | Dual-DB graceful degradation (MongoDB disconnected → PG catalog returns `200`, health returns `degraded`, Mongo endpoints return clean `503`) |

## 2. Phase 10 Checkout, PIN 560045, Demo Payment & Order Tracking Suite (`server/tests/checkoutTracking.test.js`)

Verifies all 8 Phase 10 verification groups against live PostgreSQL + MongoDB Atlas:
- **TEST 1**: PIN `560045` India Post verification (`Bengaluru`, `Arabic College`, `Bengaluru Urban`), full Address CRUD (create/read/edit/set-default/delete + `addressType`), rejection of non-Karnataka PIN (`400001`), malformed PIN (`56A04`), unverified PIN (`569999`), and admin-deactivated Karnataka PIN (`570004` → `validPostalLocation: true`, `serviceable: false`, `TEMPORARILY_UNSERVICEABLE`).
- **TEST 2–4**: UPI Demo failure & card cancellation (zero orders created, zero inventory deducted), UPI Demo success (`DEMO-UPI-...`, `PAID`, `CONFIRMED`, `OrderStatusHistory` created), duplicate idempotency submission (returns original order, single stock deduction), and `GET /api/payments/my-payments`.
- **TEST 5**: Cash on Delivery (`paymentMethod: COD`, `paymentStatus: PENDING`, `status: CONFIRMED`).
- **TEST 6**: Admin status progression (`PROCESSING` → `SHIPPED` with courier, tracking reference & remarks) persisted to `OrderStatusHistory` and synced live on customer tracking by ID and Order Number.
- **TEST 7**: Strict authorization (Customer 2 receives `403` attempting to view Customer 1's order; customers receive `403` on admin order/shipping routes).
- **TEST 8**: PostgreSQL (`Order`, `OrderItem`, `Payment`, `InventoryMovement`, `OrderStatusHistory`, `ServiceablePincodeAudit`), CSV bulk PIN import (skipping non-Karnataka PINs), and MongoDB `ProductConfigurations.linkedOrderId` cross-DB consistency.

## 3. Frontend Build Verification

```bash
npm --prefix client run build
```

## 3. End-to-End Browser Verification (Playwright)

```bash
npx playwright test
```

Playwright tests verify live browser rendering across desktop and mobile viewports: homepage editorial load, 6 categories, shop filtering, product detail customiser preview, customer auth, Karnataka shipping validation & non-Karnataka rejection, simulated checkout confirmation, custom design request flow, and Admin dashboard + Recharts rendering with zero console errors.
