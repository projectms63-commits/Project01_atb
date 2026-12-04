# ARCHITHA THREAD BANGLES

> **Every Thread Tells a Story.** — Bengaluru's online-first handmade South Indian mulberry silk thread bangles e-commerce platform.

![Brand](https://img.shields.io/badge/Brand-ARCHITHA_THREAD_BANGLES-9277B7?style=flat-square)
![Location](https://img.shields.io/badge/Atelier-Bengaluru%2C_Karnataka-B89A65?style=flat-square)
![Shipping](https://img.shields.io/badge/Shipping-Karnataka_ONLY-332C38?style=flat-square)
![Currency](https://img.shields.io/badge/Currency-INR_%E2%82%B9-B9A3D6?style=flat-square)

---

## Overview

**ARCHITHA THREAD BANGLES** is a production-oriented, full-stack e-commerce platform built for a Bengaluru-based handmade South Indian silk thread bangles studio (`@architha_thread_bangles` • `+91 9035023606`).

It unites modern minimalist luxury with traditional South Indian heritage aesthetics (Primary Lavender `#B9A3D6`, Deep Lavender `#9277B7`, Cream `#F8F3EA`, Soft Sand `#E7D8C5`, Accent Gold `#B89A65`, `Playfair Display` + `Poppins`) and a dual-database architecture separating transactional records (**PostgreSQL + Prisma**) from flexible custom bangle design documents (**MongoDB Atlas + Mongoose**).

---

## Key Features

- **Six Curated Categories & 66 Seeded Unique Products**:
  1. Traditional Thread Bangles
  2. Bridal Collection
  3. Festive Collection
  4. Daily Wear
  5. Stone Work Collection
  6. Custom Designs
- **Ready-Made, Made-to-Order & Customised Support**: Filter by category, INR price range, silk thread colour, Indian bangle size (`2.2`, `2.4`, `2.6`, `2.8`, `2.10` + custom mm), craft type, availability, search, and sort.
- **Interactive Bangle Customiser**: Live animated SVG visual preview (clearly labelled as an indicative artistic preview), silk thread shade selector, kundan/kemp stones, pearl/ghungroo beads, temple motifs, bangle counts, reference photo upload, and authoritative server-side pricing.
- **11-Stage Bespoke Custom Order Workflow**:
  `Submitted → Under Review → Quotation Prepared → Quotation Sent → Customer Approved → Payment Pending → In Production → Quality Check → Completed → Dispatched → Delivered`
  Includes quotation approval/rejection, internal Bengaluru artisan production notes, direct customer-studio messaging, and one-click conversion into authoritative PostgreSQL orders.
- **Strict Karnataka-Only Shipping Engine**:
  Backend-enforced validation against configurable Karnataka shipping zones & serviceable PIN codes across **Bengaluru, Mysuru, Mangaluru, Hubballi, Belagavi, Davanagere, Tumakuru, Shivamogga, Udupi, Hassan, Mandya, Kalaburagi, Ballari, Kolar, Chikkamagaluru, Kodagu**, and more. Non-Karnataka addresses and PIN codes are strictly rejected on both frontend and backend.
- **Simulated Payment Gateway (Demo/Test Mode Only)**:
  Supports UPI Simulation, Debit/Credit Card Simulation, and Cash on Delivery with predefined `SUCCESS`, `FAILURE`, and `CANCELLED` scenarios, demo transaction IDs, and idempotency keys preventing duplicate orders. Never collects real card numbers, CVVs, or UPI PINs.
- **Customer Dashboard**: Profile, Karnataka address book, order history & tracking timeline, wishlist, custom design requests, and notifications.
- **RBAC-Protected Admin Portal**: 12-section console with Recharts analytics (Monthly Revenue, Daily Orders, Category Sales, Best-Selling Products, Order Status Distribution), Product/Category CRUD with image uploads, Inventory & Audit Movements, Order Dispatch Management, Custom Request Quotations, Karnataka PIN Management, Reviews Moderation, and Store Settings.
- **Dual-Database Resilience**: Independent PostgreSQL & MongoDB health checks (`/api/health`) and graceful degradation so ready-made shopping stays online even if MongoDB is temporarily unreachable.

---

## Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 19, Vite 6, JavaScript, Tailwind CSS 4, React Router DOM 7, Axios, Framer Motion, Lucide React, React Hook Form, Zod, Recharts |
| **Backend** | Node.js, Express.js, JWT, bcryptjs, Multer, Nodemailer, Helmet, CORS, Express Rate Limit, Zod |
| **Primary DB (Transactional)** | PostgreSQL + Prisma ORM (19 core models + newsletter subscribers) |
| **Secondary DB (Document)** | MongoDB / MongoDB Atlas + Mongoose ODM (5 design collections) |
| **Media & DevOps** | Cloudinary SDK (with local `/uploads` fallback), Docker & Docker Compose, Playwright E2E |

---

## Project Structure

```text
Architha_thread_bangles/
├── client/                  # React + Vite frontend
│   ├── public/images/       # Locally hosted studio & bangle photography
│   └── src/
│       ├── animations/      # Framer Motion reusable variants
│       ├── components/      # Layout, common motifs, shop cards, live customizer
│       ├── context/         # Auth, Cart/Wishlist, Toast contexts
│       ├── layouts/         # MainLayout & AdminLayout
│       ├── pages/           # Storefront, Account, and 12 Admin views
│       ├── routes/          # ProtectedRoute & AdminRoute guards
│       ├── services/        # Centralized Axios API modules
│       ├── styles/          # Tailwind theme & brand tokens
│       └── utils/           # INR formatters, colour palettes, helpers
├── server/                  # Express REST API server
│   ├── config/              # Env, PostgreSQL/Prisma, MongoDB/Mongoose, Cloudinary, Mailer
│   ├── controllers/         # Modular domain controllers
│   ├── middleware/          # Auth/RBAC, error handling, uploads, DB guards
│   ├── models/              # 5 Mongoose schemas
│   ├── prisma/              # Prisma schema & PostgreSQL models
│   ├── routes/              # REST route definitions
│   ├── seeders/             # 66 unique products + Karnataka PINs + demo data
│   ├── services/            # Shipping, pricing, order/payment, email services
│   ├── tests/               # Full 27-workflow & dual-DB integration tests
│   └── validators/          # Zod schemas
├── docs/                    # Architecture, API, Database, Testing & Deployment docs
├── logs/                    # Structured JSON server logs
├── docker-compose.yml       # PostgreSQL + MongoDB + Server + Client stack
└── README.md
```

---

## Local Development Setup

### 1. Prerequisites
- Node.js 20+ and npm 10+
- PostgreSQL 15+ (or Docker Compose / `npx --prefix server prisma dev`)
- MongoDB 7+ or MongoDB Atlas connection string

### 2. Configure Environment Variables

Copy `.env.example` files and fill in your credentials (never commit `.env` files):

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

See `server/.env.example` for `DATABASE_URL`, `MONGODB_URI`, `JWT_SECRET`, `EMAIL_USER`, `EMAIL_PASS`, and `CLOUDINARY_*`.

### 3. Install Dependencies

```bash
npm run install:all
```

### 4. Push Schema & Seed Databases (PostgreSQL + MongoDB)

```bash
npm --prefix server run prisma:generate
npm --prefix server run prisma:push
npm --prefix server run seed
```

### 5. Run Locally

```bash
# Terminal 1 — Backend API (http://localhost:5000)
npm run dev:server

# Terminal 2 — Frontend Storefront (http://localhost:5173)
npm run dev:client
```

### Seeded Demo Accounts (Development / Evaluation Only)

| Role | Email | Password |
|---|---|---|
| **Admin** | `admin@archithabangles.in` | `Admin@Architha2026` |
| **Customer (Bengaluru)** | `ananya.rao@example.com` | `Customer@123` |
| **Customer (Mysuru)** | `kavya.gowda@example.com` | `Customer@123` |
| **Customer (Hubballi)** | `shreya.kulkarni@example.com` | `Customer@123` |

### Sample Promo Coupons
- `ARCHITHA10` — 10% off orders ₹999+ (up to ₹350)
- `KARNATAKA100` — ₹100 flat off orders ₹799+
- `BRIDAL250` — ₹250 flat off orders ₹2,499+

---

## Running with Docker Compose

```bash
docker compose up --build
```

- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:5000/api/health`

---

## Running Tests

```bash
# Backend 27-workflow + Dual-DB + Graceful Degradation Integration Suite
npm run test:backend

# Frontend Production Build Verification
npm run build:client

# Playwright End-to-End Browser Tests
npm run test:e2e
```

---

## Documentation Index

- [Architecture Guide](docs/ARCHITECTURE.md)
- [REST API Reference](docs/API.md)
- [Database Design (PostgreSQL & MongoDB)](docs/DATABASE.md)
- [Testing Report & Matrix](docs/TESTING.md)
- [Deployment Guide](docs/DEPLOYMENT.md)

---

**ARCHITHA THREAD BANGLES** • Bengaluru, Karnataka, India • `+91 9035023606` • `@architha_thread_bangles`
