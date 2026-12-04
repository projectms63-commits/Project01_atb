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

## 2. Frontend Build Verification

```bash
npm --prefix client run build
```

## 3. End-to-End Browser Verification (Playwright)

```bash
npx playwright test
```

Playwright tests verify live browser rendering across desktop and mobile viewports: homepage editorial load, 6 categories, shop filtering, product detail customiser preview, customer auth, Karnataka shipping validation & non-Karnataka rejection, simulated checkout confirmation, custom design request flow, and Admin dashboard + Recharts rendering with zero console errors.
