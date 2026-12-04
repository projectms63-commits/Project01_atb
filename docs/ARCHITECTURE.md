# ARCHITHA System Architecture

## 1. High-Level Architecture

ARCHITHA THREAD BANGLES follows a modular, service-oriented three-tier architecture designed for clean separation of concerns, strict server-side integrity, and independent database resilience.

```text
[React + Vite + Tailwind + Framer Motion SPA]
                    │  HTTPS / REST + JWT (Bearer & httpOnly Cookie)
                    ▼
[Express.js REST API + Helmet + Rate Limit + Zod Validation + RBAC]
        ├── services/shippingService.js   (Strict Karnataka PIN & Zone Engine)
        ├── services/pricingService.js    (Authoritative INR Pricing & Coupons)
        ├── services/orderService.js      (PG ACID Order/Stock + Mongo Reconciliation)
        └── services/emailService.js      (Nodemailer + Branded HTML + Notifications)
             │                                           │
             ▼                                           ▼
[PostgreSQL via Prisma ORM]               [MongoDB Atlas via Mongoose ODM]
• Users, Addresses, Auth                  • ProductDesignSpecifications
• Products, Categories, Variants          • ProductConfigurations
• Inventory & InventoryMovements          • CustomDesignRequests
• Cart, CartItems, Wishlist, Coupons      • DesignTemplates
• Orders, OrderItems, Payments            • CustomProductionNotes
• ShippingZones, ServiceablePincodes
• Reviews, StoreSettings, Notifications
```

## 2. Dual-Database Boundary & Authority Rules

1. **Single Source of Truth per Domain**:
   - **PostgreSQL** is the *sole authoritative source* for accounts, authentication, addresses, inventory quantities, stock movements, orders, order totals, coupons, Karnataka shipping rules, and payment status.
   - **MongoDB** is the *sole authoritative source* for unstructured/flexible design specifications, customizer configurations, multi-stage custom design requests, design templates, and artisan production notes.
2. **Stable Cross-Database Identifiers**:
   - PostgreSQL `Product.mongoSpecId` ↔ MongoDB `ProductDesignSpecifications._id` (and `productId: PG UUID`).
   - PostgreSQL `CartItem.customConfigMongoId` / `OrderItem.customConfigMongoId` ↔ MongoDB `ProductConfigurations._id`.
   - PostgreSQL `Order.customRequestMongoId` ↔ MongoDB `CustomDesignRequests._id` (and `linkedOrderId: PG UUID`).
3. **Cross-Database Failure Handling & Reconciliation**:
   - Transactions **never** assume two-phase distributed ACID across PostgreSQL and MongoDB.
   - When placing an order, PostgreSQL commits the authoritative transaction first (stock validation, atomic deduction, order & order items, inventory movements, idempotent payment record, cart clearing).
   - MongoDB linkage (`ProductConfiguration.linkedOrderId` / `CustomDesignRequest.linkedOrderId`) executes after PostgreSQL commit; if MongoDB is unreachable during linkage, the PostgreSQL order remains safely committed and a structured reconciliation error is logged (`logs/server.log`) for replay.
4. **Graceful Degradation**:
   - `GET /api/health` independently probes PostgreSQL (`SELECT 1`) and MongoDB (`db.adminCommand('ping')`).
   - If MongoDB is temporarily offline, ready-made catalogue browsing, cart, Karnataka checkout, orders, and admin management continue working seamlessly (HTTP 200), while Mongo-dependent custom design write endpoints return clean HTTP `503` responses with clear guidance.

## 3. Security Controls

- **Authentication**: bcrypt password hashing (12 salt rounds), JWT signed tokens supporting both `Authorization: Bearer` and `httpOnly` cookies.
- **RBAC**: Every `/api/admin/*` route enforces `requireAuth` followed by `requireAdmin` on the server.
- **Server-Side Pricing**: Frontend prices, discounts, shipping charges, and customization add-ons are never trusted; `pricingService.js` and `shippingService.js` recompute all INR totals from PostgreSQL records.
- **Payment Idempotency**: `Payment.idempotencyKey` has a unique database constraint so retried or double-submitted requests return the original order rather than creating duplicates.
- **Karnataka Shipping Enforcement**: `shippingService.js` rejects non-Karnataka states and validates 6-digit PIN codes strictly against active PostgreSQL `ServiceablePincode` records.
- **Upload Safety**: Multer enforces image MIME/extension whitelists (`jpg`, `jpeg`, `png`, `webp`) and a 5 MB per-file cap, uploading to Cloudinary when configured or falling back cleanly to local `/uploads/`.
