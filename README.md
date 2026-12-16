# KOVA — Full-Stack Commercial E-Commerce Platform

A production-style, full-stack e-commerce web application built from scratch with **React + Vite + Tailwind CSS**, **Node.js + Express**, **PostgreSQL + Sequelize ORM**, **Amazon S3 (with local storage adapter)**, and **Razorpay** payment verification, engineered for deployment on **AWS (ALB + Private EC2 + RDS + S3)**.

---

## 1. Key Features

### Customer Storefront
- **Editorial Home Page**: Hero showcase, live search bar, curated categories grid, featured/trending/best-selling product sections, promotional banner, and database-backed newsletter subscription.
- **Catalog & Filtering**: Full product directory with category filtering, min/max price filtering, availability toggle, sorting (`newest`, `popular`, `rating`, `price_asc`, `price_desc`), pagination, loading skeletons, and empty states.
- **Product Details**: Multi-image gallery, live stock & discount badges, specifications table, related products, wishlist toggle, and **verified-purchaser-only customer reviews**.
- **Authentication & Security**: Registration, login, logout (stateless cross-node revocation via `token_version`), email verification, forgot/reset password, and HttpOnly JWT cookies.
- **Shopping Bag & Checkout**: Persistent cart, stock validation, promo coupon engine (`WELCOME10`, `KOVA1500`, `STUDIO20`), saved address selection, Razorpay payment checkout (live test mode & local HMAC-signed simulator), automatic inventory reservation & rollback on failed/cancelled payments.
- **Customer Account**: Profile management with avatar upload, password change, saved addresses CRUD, wishlist management, and order history with a 5-stage visual order status tracker.

### Secure Admin Dashboard (`/admin`)
- **Role-Based Access Control**: Strictly isolated to `role = 'admin'` via `requireAdmin` backend middleware and `AdminRoute` frontend guard.
- **Analytics Overview**: Total revenue, orders, customers, catalog size, low-stock alerts, 14-day revenue chart, category revenue breakdown, and recent orders table.
- **Full Operations Suite**:
  - Products CRUD with multi-image upload, primary image selection, and image cleanup.
  - Categories CRUD with cover image upload.
  - Inventory management (available vs. reserved stock & low-stock alerts).
  - Order fulfillment status updates with carrier and tracking numbers.
  - Customer directory, detailed profile inspection, and account activation/suspension.
  - Promotional coupons management, review moderation, and Razorpay payment audit ledger.

---

## 2. Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, Vite, JavaScript, Tailwind CSS, React Router v7, Axios, Lucide React |
| **Backend** | Node.js, Express.js, JWT (`jsonwebtoken`), `bcryptjs`, Zod validation, Helmet, CORS, Rate Limiting, Multer |
| **Database** | PostgreSQL 16+, Sequelize ORM, Sequelize CLI migrations & seeders |
| **Storage** | Amazon S3 (`@aws-sdk/client-s3`, `@aws-sdk/s3-request-presigner`) + configurable local storage adapter |
| **Payments** | Razorpay Orders API + HMAC-SHA256 cryptographic signature & webhook verification |
| **Testing** | Vitest, Supertest, React Testing Library, JSDOM |
| **AWS Ops** | Nginx reverse proxy, PM2 cluster mode, Amazon RDS PostgreSQL, IAM EC2 Instance Profile, S3 Gateway VPC Endpoint, CloudWatch JSON logs |

---

## 3. Architecture Overview

```text
Internet -> Application Load Balancer (Public Subnets, HTTPS :443)
              |
              v
         Private EC2 Instances (Private Subnets, Auto Scaling Group)
           |-- Nginx (:80) serves React build (frontend/dist) + proxies /api/*
           |-- PM2 Cluster runs Express API (127.0.0.1:5050)
                 |
                 |---- Amazon RDS PostgreSQL (Isolated DB Subnet, TLS)
                 |---- Amazon S3 Private Bucket (via S3 Gateway VPC Endpoint + IAM Role)
```

For deep details on request flows, stateless JWT revocation, ACID transaction locking, private S3 presigned URLs, and VPC security groups, read [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

---

## 4. Local Development Setup

### Prerequisites
- Node.js `v20+` (tested on `v24.21.0`)
- PostgreSQL `16+` running on `127.0.0.1:5432`

### Step 1: Install Dependencies
```bash
cd backend && npm install
cd ../frontend && npm install
```

### Step 2: Configure Environment Variables
Copy the example environment files and update values as needed:
```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```
Update `backend/.env` with your local PostgreSQL credentials (`DB_USER`, `DB_PASSWORD`).

### Step 3: Initialize PostgreSQL, Migrate, and Seed Data
```bash
cd backend
npm run db:setup     # Creates kova_ecommerce and kova_ecommerce_test databases
npm run db:migrate   # Creates all 16 relational tables, constraints & indexes
npm run db:seed      # Seeds demo users, categories, 9 products, coupons, orders & reviews
```

**Seeded Demo Accounts**:
- **Admin**: `admin@kova.store` / `Admin@1234`
- **Customer (Verified Buyer)**: `aarav.mehta@example.com` / `Customer@123`
- **Customer 2**: `priya.nair@example.com` / `Customer@123`
- **Promo Codes**: `WELCOME10`, `KOVA1500`, `STUDIO20`

### Step 4: Run Backend & Frontend Locally
Open two terminals:
```bash
# Terminal 1 - Backend API (http://localhost:5050)
cd backend
npm run dev

# Terminal 2 - Frontend Vite Dev Server (http://localhost:5173)
cd frontend
npm run dev
```

---

## 5. Environment Variables Reference

| Variable | Description | Default / Example |
| :--- | :--- | :--- |
| `NODE_ENV` | Runtime environment (`development`, `test`, `production`) | `development` |
| `PORT` | Backend Express listening port | `5050` |
| `CLIENT_URL` | Allowed CORS frontend origin(s) | `http://localhost:5173` |
| `DB_HOST`, `DB_PORT`, `DB_NAME` | PostgreSQL connection host/port/database | `127.0.0.1`, `5432`, `kova_ecommerce` |
| `DB_USER`, `DB_PASSWORD`, `DB_SSL` | Database credentials & SSL toggle (`true` for RDS) | `postgres`, `""`, `false` |
| `JWT_SECRET`, `JWT_EXPIRES_IN` | JWT signing secret & lifetime | `min 32+ chars`, `7d` |
| `COOKIE_NAME`, `COOKIE_SECURE` | Auth cookie name & HTTPS-only flag (`true` in prod) | `kova_token`, `false` |
| `STORAGE_DRIVER` | `local` (dev disk) or `s3` (Amazon S3) | `local` |
| `AWS_REGION`, `AWS_S3_BUCKET` | Target AWS region and private S3 bucket name | `ap-south-1`, `your-private-kova-bucket` |
| `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` | Optional local keys; **leave empty on EC2** to use IAM Role | `""` |
| `S3_PRESIGNED_URL_EXPIRES` | Presigned GET URL lifetime in seconds | `900` |
| `RAZORPAY_MODE` | `simulate` (local signed test checkout) or `razorpay` (live test keys) | `simulate` |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` | Razorpay Test API credentials (`rzp_test_...`) | `rzp_test_...` |
| `RAZORPAY_WEBHOOK_SECRET` | Razorpay webhook HMAC secret | `rzp_webhook_...` |

---

## 6. S3 & Razorpay Configuration

### Amazon S3 Setup (Production & Optional Local Test)
1. Create a private S3 bucket with **Block all public access** enabled and default AES-256 encryption.
2. Attach [deploy/aws/iam-s3-policy.json](deploy/aws/iam-s3-policy.json) to your EC2 IAM Instance Role.
3. Set `STORAGE_DRIVER=s3`, `AWS_REGION=ap-south-1`, and `AWS_S3_BUCKET=<your-bucket>` in `backend/.env` (leave AWS access keys blank on EC2).
4. Product images uploaded via `/admin/products` are stored as private objects (`products/<uuid>.jpg`) and served using short-lived presigned URLs.

### Razorpay Test Mode Setup
- **Local Zero-Key Mode (`RAZORPAY_MODE=simulate`)**: Runs a realistic Razorpay checkout modal in the frontend while the backend still creates gateway orders, signs payloads, and enforces cryptographic `HMAC-SHA256` verification + failure rollbacks.
- **Razorpay Live Test Mode (`RAZORPAY_MODE=razorpay`)**: Sign in to the Razorpay Dashboard, generate `rzp_test_*` keys, place them in `backend/.env`, and restart the backend. Checkout automatically opens the official Razorpay Checkout popup.

---

## 7. API Documentation

Base URL: `/api` (health probe at `GET /api/health`).

- **Auth (`/api/auth`)**: `POST /register`, `POST /login`, `POST /admin/login`, `POST /logout`, `GET /me`, `POST /verify-email`, `POST /resend-verification`, `POST /forgot-password`, `POST /reset-password`
- **Users (`/api/users`)**: `GET /profile`, `PUT /profile`, `PUT /change-password`, `GET /addresses`, `POST /addresses`, `PUT /addresses/:id`, `DELETE /addresses/:id`, `PATCH /addresses/:id/default`
- **Catalog (`/api/products`, `/api/categories`)**: `GET /products` (supports `search`, `category`, `minPrice`, `maxPrice`, `inStock`, `featured`, `trending`, `bestseller`, `sort`, `page`, `limit`), `GET /products/:slugOrId`, `GET /products/:slugOrId/related`, `GET /categories`, `GET /categories/:slug`
- **Cart & Wishlist (`/api/cart`, `/api/wishlist`, `/api/coupons`)**: `GET /cart`, `POST /cart/items`, `PUT /cart/items/:itemId`, `DELETE /cart/items/:itemId`, `DELETE /cart`, `POST /cart/apply-coupon`, `DELETE /cart/remove-coupon`, `GET /wishlist`, `POST /wishlist/items`, `DELETE /wishlist/items/:productId`, `POST /coupons/validate`
- **Orders & Payments (`/api/orders`, `/api/payments`)**: `POST /orders`, `GET /orders`, `GET /orders/:id`, `POST /orders/:id/cancel`, `GET /payments/config`, `POST /payments/create-order`, `POST /payments/verify`, `POST /payments/fail`, `POST /payments/webhook`
- **Reviews & Uploads (`/api/reviews`, `/api/uploads`, `/api/newsletter`)**: `GET /reviews/product/:productId`, `POST /reviews/product/:productId` (verified buyer only), `DELETE /reviews/:id`, `POST /uploads/product-images` (admin), `POST /uploads/category-image` (admin), `POST /uploads/avatar`, `POST /newsletter/subscribe`
- **Admin (`/api/admin`, requires `admin` role)**: `GET /analytics`, CRUD on `/products`, `/categories`, `/coupons`, `GET /inventory`, `PATCH /inventory/:productId`, `GET /orders`, `PATCH /orders/:id/status`, `GET /customers`, `GET /customers/:id`, `PATCH /customers/:id/status`, `GET /reviews`, `PATCH /reviews/:id/approval`, `DELETE /reviews/:id`, `GET /payments`

---

## 8. Running Tests

```bash
# Backend unit tests + PostgreSQL API integration suite
cd backend && npm test

# Frontend Vitest + React Testing Library suite & production build
cd frontend && npm test && npm run build
```

---

## 9. AWS Production Deployment Guide

1. **Provision Network & Security Groups**:
   - Create a VPC with 2 public subnets (for the **ALB**), 2 private application subnets (for **EC2**), and 2 isolated DB subnets (for **RDS PostgreSQL**).
   - Attach an **S3 Gateway VPC Endpoint** to the private route tables.
   - Security Groups: ALB accepts `443/80` from `0.0.0.0/0`; EC2 accepts `80` only from ALB SG; RDS accepts `5432` only from EC2 SG.
2. **Launch RDS PostgreSQL**:
   - Provision PostgreSQL 16 on Amazon RDS (`db.t4g.micro` or larger, Multi-AZ for HA).
3. **Provision EC2 Instances (Private Subnets)**:
   - Attach the IAM Instance Role containing [deploy/aws/iam-s3-policy.json](deploy/aws/iam-s3-policy.json).
   - Install Node.js 20+, Nginx, PM2 (`npm i -g pm2`), and Amazon CloudWatch Logs Agent.
   - Clone repo to `/var/www/kova`, install dependencies, build frontend (`npm run build`), run `npm run db:migrate` once against RDS.
4. **Configure PM2 & Nginx**:
   - Copy [deploy/pm2/ecosystem.config.cjs](deploy/pm2/ecosystem.config.cjs) and start API cluster: `pm2 start deploy/pm2/ecosystem.config.cjs --env production && pm2 save`.
   - Copy [deploy/nginx/kova.conf](deploy/nginx/kova.conf) to `/etc/nginx/conf.d/kova.conf` and reload Nginx: `sudo nginx -t && sudo systemctl reload nginx`.
5. **Configure ALB Target Group**:
   - Point ALB HTTPS `:443` listener to EC2 Target Group on port `:80` with health check path `/api/health` (`200 OK`).

---

## 10. Troubleshooting

- **Database connection refused**: Ensure PostgreSQL is running on `DB_HOST:DB_PORT` and `backend/.env` matches your credentials. On AWS RDS, set `DB_SSL=true`.
- **Cookies not sent in browser**: Ensure `CLIENT_URL` in `backend/.env` matches the exact frontend origin and `COOKIE_SECURE=true` is only enabled when served behind HTTPS / ALB.
- **Windows Smart App Control & Rollup**: If Windows Application Control blocks native `.node` Rollup binaries during `vite build` or `vitest`, use `@rollup/wasm-node` (configured in `frontend/package.json` `overrides`).
