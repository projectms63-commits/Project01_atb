# ARCHITHA Database Design

## 1. PostgreSQL Schema (Prisma ORM — `server/prisma/schema.prisma`)

PostgreSQL serves as the primary relational, ACID-compliant database.

| # | Model | Purpose & Key Constraints |
|---|---|---|
| 1 | `User` | Customer & Admin identities (`email` unique, `role` enum `CUSTOMER \| ADMIN`, bcrypt hash, reset tokens) |
| 2 | `Address` | Indian format addresses defaulting to `Karnataka`, `India` with `addressType` (`HOME \| WORK \| OTHER`), default flag & 6-digit `pincode` index |
| 3 | `Category` | 6 curated bangle collections (`name`, `slug` unique, `displayOrder`) |
| 4 | `Product` | Core SKU catalog (`name`, `slug`, `sku` unique, INR `price`/`discountPrice`, `productType`, sizes, `mongoSpecId`) |
| 5 | `ProductVariant` | Optional size/colour SKU variants (`[productId, size, color]` unique) |
| 6 | `Inventory` | Authoritative stock quantities & low-stock thresholds |
| 7 | `InventoryMovement` | Immutable stock audit log (`STOCK_IN`, `SALE`, `RETURN`, `ADJUSTMENT`, `RESERVATION`, `RELEASE`) |
| 8 | `Cart` | One persistent shopping cart per user (`userId` unique) with optional `couponId` |
| 9 | `CartItem` | Line items linking `productId`, selected `size`, `customConfigMongoId`, server-calculated `extraPrice` |
| 10 | `Order` | Authoritative order header (`orderNumber` unique, `addressSnapshot`, INR totals, `status`, `paymentStatus`, dispatch info) |
| 11 | `OrderItem` | Immutable snapshot of purchased products & customisations at checkout time |
| 12 | `Payment` | Simulated payment transactions (`idempotencyKey` unique, `transactionId` unique, method, scenario, status) |
| 13 | `Wishlist` | Saved favourite products (`[userId, productId]` unique) |
| 14 | `Coupon` | Percentage/flat INR promotional rules with minimum order, caps, validity windows, usage counts |
| 15 | `Review` | Product ratings (`1–5`), verified purchase indicator, moderation flag (`[userId, productId]` unique) |
| 16 | `ShippingZone` | Karnataka regional zones (`Bengaluru Metropolitan`, `South & Central Karnataka`, `Coastal & North Karnataka`) |
| 17 | `ServiceablePincode` | 1,348 authoritative India Post Karnataka PIN codes (`pincode` unique, `city`, `area`, `district`, `state="Karnataka"`, `country`, `isServiceable`, `deliveryCharge`, `estimatedDeliveryDays`) |
| 18 | `ServiceablePincodeAudit` | Admin audit log tracking PIN creation, edits, activation/deactivation toggles, CSV bulk imports, and deletions |
| 19 | `OrderStatusHistory` | Immutable timeline audit trail per order (`orderId`, `previousStatus`, `newStatus`, `remarks`, `updatedBy`, `updatedByRole`, `createdAt`) |
| 20 | `StoreSettings` | Singleton (`id="default"`) storing brand metadata, standard sizes, policies, and tax rate |
| 21 | `Notification` | In-app customer notifications for orders, payments, and custom quotations |
| 22 | `NewsletterSubscriber` | Email newsletter opt-ins from storefront footer/homepage |

## 2. MongoDB Atlas Collections (Mongoose ODM — `server/models/`)

MongoDB stores rich, evolving artisanal design specifications without rigid relational migrations.

| # | Collection | Purpose & Cross-DB Link |
|---|---|---|
| 1 | `ProductConfigurations` | Customer-configured inline customisations (`userId`, `productId`, `linkedOrderId`, thread colors, stones, beads, decorations, reference image) |
| 2 | `CustomDesignRequests` | Full 11-stage custom bangle requests (`requestCode`, `userId`, quotation subdocument, `statusHistory[]`, `customerMessages[]`, `linkedOrderId`) |
| 3 | `DesignTemplates` | Reusable South Indian bangle design blueprints used to inspire custom orders |
| 4 | `ProductDesignSpecifications` | Rich craft metadata (`productId`, silk grade, base material, wrapping technique, care instructions, `customizationMatrix`) |
| 5 | `CustomProductionNotes` | Internal Bengaluru studio artisan notes & QC checklists linked to `customRequestId` and `linkedOrderId` |

## 3. Migrations & Seeding Commands

```bash
# Generate Prisma Client
npm --prefix server run prisma:generate

# Create & apply SQL migration (production / dev)
npm --prefix server run prisma:migrate

# Push schema directly during rapid dev
npm --prefix server run prisma:push

# Idempotently seed 6 categories, 66 products, 52 Karnataka PINs, coupons, templates & demo records
npm --prefix server run seed
```
