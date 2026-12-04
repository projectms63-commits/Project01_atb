# ARCHITHA Production Deployment Guide

> **Hosting Notice:** Do not assume any third-party free tier is guaranteed to remain free indefinitely. Review pricing, bandwidth, and compute limits for each chosen provider before going live.

## Recommended Independent Deployment Topology

- **Frontend (`client/`)**: Vercel (or Netlify / Cloudflare Pages / Nginx container)
- **Backend API (`server/`)**: Render, Railway, Fly.io, AWS App Runner, or a Dockerized Node.js host
- **Primary Database**: Managed PostgreSQL (Neon, Supabase Postgres, RDS, or Railway Postgres)
- **Secondary Document Database**: MongoDB Atlas (M0/Dedicated cluster in `ap-south-1` Mumbai for lowest Karnataka latency)
- **Media Storage**: Cloudinary (configured automatically when `CLOUDINARY_*` env vars are provided)
- **Transactional Email**: Authenticated SMTP provider (Resend SMTP, Brevo, Postmark, or Gmail App Password)

## 1. Backend Environment Configuration (`server/.env`)

Set the following secrets securely in your hosting provider's secret manager (never commit `.env` to Git):

```env
PORT=5000
NODE_ENV=production
CLIENT_URL=https://your-architha-domain.vercel.app
DATABASE_URL=postgresql://USER:PASSWORD@HOST:5432/architha_db?sslmode=require
MONGODB_URI=mongodb+srv://USER:PASSWORD@cluster.mongodb.net/architha_designs?retryWrites=true&w=majority
JWT_SECRET=<generate-64-char-random-hex>
EMAIL_USER=<your-smtp-user>
EMAIL_PASS=<your-smtp-app-password>
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
CLOUDINARY_CLOUD_NAME=<your-cloud-name>
CLOUDINARY_API_KEY=<your-api-key>
CLOUDINARY_API_SECRET=<your-api-secret>
```

## 2. Database Migration & Initial Seeding

Run once against your production PostgreSQL and MongoDB Atlas instances:

```bash
cd server
npx prisma generate
npx prisma migrate deploy
node seeders/seedAll.js
```

> **Security Reminder:** After verifying your deployment, immediately change the seeded admin password (`admin@archithabangles.in`) or create a fresh production admin user and remove demo accounts.

## 3. Frontend Deployment (`client/`)

Set the build-time environment variable:
```env
VITE_API_URL=https://api.your-architha-domain.com/api
```

Build command: `npm run build` • Output directory: `dist`

For SPA client-side routing on Vercel, add a rewrite so all non-asset routes serve `/index.html`. For Docker/Nginx deployments, `client/nginx.conf` already includes `try_files $uri $uri/ /index.html;`.

## 4. Health Monitoring & Logging

- Configure your host's readiness/liveness probe to poll `GET /api/health`.
- HTTP `200` with `"status": "healthy"` confirms both PostgreSQL and MongoDB Atlas are reachable.
- HTTP `200` with `"status": "degraded"` alerts that PostgreSQL is healthy while MongoDB Atlas needs attention.
- Structured JSON logs are written to `stdout` and `logs/server.log`.

## 5. Containerized Deployment (Docker Compose)

```bash
docker compose up -d --build
```
