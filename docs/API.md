# ARCHITHA REST API Documentation

Base URL (local): `http://localhost:5000/api`

All responses use standard JSON format:
```json
{ "success": true, "message": "...", "...": "..." }
```

## Health Check
- `GET /api/health` — Returns independent health status for `postgresql` and `mongodb` (`healthy` / `degraded` / `unhealthy`).

## Authentication & Account (`/api/auth`)
- `POST /api/auth/register` — Register new customer account (`name`, `email`, `phone`, `password`).
- `POST /api/auth/login` — Authenticate customer or admin; returns JWT + sets cookie.
- `POST /api/auth/logout` — Clears auth cookie.
- `POST /api/auth/forgot-password` — Generates hashed 1-hour password reset token & sends email.
- `POST /api/auth/reset-password` — Resets password using valid token.
- `GET /api/auth/me` *(Auth)* — Fetch authenticated user, addresses, and counts.
- `PUT /api/auth/profile` *(Auth)* — Update name & phone.
- `GET /api/auth/addresses` *(Auth)* — List saved addresses.
- `POST /api/auth/addresses` *(Auth)* — Save verified Karnataka address (`HOME \| WORK \| OTHER`, rejects non-Karnataka/inactive/unverified PINs).
- `PUT /api/auth/addresses/:id` *(Auth)* — Update saved Karnataka address.
- `PATCH /api/auth/addresses/:id/default` *(Auth)* — Set default Karnataka delivery address.
- `DELETE /api/auth/addresses/:id` *(Auth)* — Delete saved address.
- `GET /api/auth/notifications` *(Auth)* — Fetch user notifications.
- `PATCH /api/auth/notifications/:id/read` & `PATCH /api/auth/notifications/read-all` *(Auth)*.

## Catalogue & Storefront
- `GET /api/products` — Supports `search`, `category`, `minPrice`, `maxPrice`, `color`, `size`, `productType`, `availability`, `featured`, `bestSeller`, `sort` (`newest`, `popular`, `price_asc`, `price_desc`), `page`, `limit`.
- `GET /api/products/:id` — Fetch by UUID or slug; merges PostgreSQL product/inventory/reviews with MongoDB `ProductDesignSpecification` and returns related products.
- `POST /api/products/:id/reviews` *(Auth)* — Create/update product review and recalculate ratings.
- `GET /api/categories` — List active categories (6 primary lines).
- `GET /api/design-templates` — Fetch reusable MongoDB `DesignTemplates`.
- `GET /api/store-settings` — Public store metadata, standard sizes, and policies.
- `POST /api/newsletter` — Subscribe email to newsletter.

## Cart & Wishlist *(Auth)*
- `GET /api/cart` — Fetch cart with authoritative server-computed INR totals.
- `POST /api/cart` — Add item (ready-made, made-to-order, or customized with MongoDB `ProductConfiguration`).
- `PUT /api/cart/:id` — Update quantity or bangle size.
- `DELETE /api/cart/:id` — Remove cart item.
- `POST /api/cart/apply-coupon` & `DELETE /api/cart/coupon` — Apply/remove coupon.
- `GET /api/wishlist`, `POST /api/wishlist/:productId`, `DELETE /api/wishlist/:productId`.

## Karnataka Shipping
- `POST /api/shipping/validate` — Validate `{ pincode, state, subtotal }` separating India Post Karnataka postal location verification from admin delivery serviceability.
- `GET /api/shipping/lookup/:pincode` — Fast postal lookup returning verified city/area/district/state and delivery eligibility for live address auto-fill.
- `GET /api/shipping/serviceable-pincodes` — Paginated, filterable directory of Karnataka PIN codes & zones (`search`, `district`, `city`, `status`).

## Orders & Simulated Payments *(Auth)*
- `POST /api/payments/simulate` — Authoritative idempotent ARCHITHA Demo Payment checkout (`UPI_SIMULATED`, `CARD_SIMULATED`, `COD`; `SUCCESS`, `FAILURE`, `CANCELLED`).
- `GET /api/payments/my-payments` — Authenticated customer's simulated payment history.
- `POST /api/orders` — Direct order creation endpoint (delegates to order/payment service).
- `GET /api/payments/:id` — Fetch demo payment record (strictly owner or admin).
- `GET /api/orders/my-orders` — Customer order history including `statusHistory`.
- `GET /api/orders/:id` — Detailed order + `OrderStatusHistory` timeline by UUID or order number (`ARC-2026-...`), strictly restricted to owner or admin.
- `PATCH /api/orders/:id/cancel` — Cancel eligible order and atomically restore stock.

## Custom Design Requests *(Auth + MongoDB)*
- `POST /api/custom-designs` — Submit custom bangle request (supports multipart `referenceImages`).
- `POST /api/custom-designs/upload-reference` — Upload single reference photo for inline product customiser.
- `GET /api/custom-designs/my-requests` — List customer's custom requests.
- `GET /api/custom-designs/:id` — View request details & status history.
- `PATCH /api/custom-designs/:id/respond` — Customer approves (`APPROVE`) or declines (`REJECT`) quotation.
- `POST /api/custom-designs/:id/messages` — Post message on request thread.

## Admin Endpoints *(Auth + `ADMIN` Role)*
- `GET /api/admin/dashboard` — KPIs, recent orders, low-stock alerts.
- `GET /api/admin/analytics` — Recharts-ready revenue, daily orders, category sales, best sellers, status distribution.
- `GET /api/admin/customers` — Customer list with order counts & total INR spend.
- `POST /api/admin/upload` — Upload product images (Cloudinary or local `/uploads/products`).
- `POST /api/admin/products`, `PUT /api/admin/products/:id`, `DELETE /api/admin/products/:id`.
- `POST /api/admin/categories`, `PUT /api/admin/categories/:id`, `DELETE /api/admin/categories/:id`.
- `GET /api/admin/inventory`, `PATCH /api/admin/inventory/:id`.
- `GET /api/admin/orders`, `PATCH /api/admin/orders/:id/status`.
- `GET /api/admin/payments`.
- `GET /api/admin/custom-designs`, `PATCH /api/admin/custom-designs/:id`, `POST /api/admin/custom-designs/:id/notes`, `POST /api/admin/custom-designs/:id/convert-to-order`.
- `GET /api/admin/shipping/zones`, `POST /api/admin/shipping/zones`, `PUT /api/admin/shipping/zones/:id`.
- `POST /api/admin/shipping/pincodes`, `POST /api/admin/shipping/pincodes/bulk-import`, `PUT /api/admin/shipping/pincodes/:id`, `PATCH /api/admin/shipping/pincodes/:id/toggle`, `DELETE /api/admin/shipping/pincodes/:id`, `GET /api/admin/shipping/audit`.
- `GET /api/admin/reviews`, `PATCH /api/admin/reviews/:id`, `DELETE /api/admin/reviews/:id`.
- `GET /api/admin/coupons`, `POST /api/admin/coupons`, `DELETE /api/admin/coupons/:id`.
- `GET /api/admin/settings`, `PUT /api/admin/settings`.
