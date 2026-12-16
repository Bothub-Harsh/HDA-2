# KOVA E-Commerce Platform — System & AWS Cloud Architecture

## 1. High-Level Architecture

KOVA is designed as a stateless, horizontally scalable, three-tier web application ready for high-availability AWS VPC deployment.

```text
                              Internet (HTTPS :443)
                                       |
                        +------------------------------+
                        |  Application Load Balancer   |
                        |      (Public Subnets)        |
                        |   TLS Termination + WAF      |
                        +--------------+---------------+
                                       | HTTP :80 (Health: GET /api/health)
                 +---------------------+---------------------+
                 |                                           |
     +-----------v------------+                 +------------v-----------+
     | Private EC2 Instance A |                 | Private EC2 Instance B |
     |   (Private Subnet 1)   |                 |   (Private Subnet 2)   |
     |  - Nginx (:80)         |                 |  - Nginx (:80)         |
     |  - React SPA (dist/)   |                 |  - React SPA (dist/)   |
     |  - PM2 Cluster (:5000) |                 |  - PM2 Cluster (:5000) |
     +----+--------------+----+                 +----+--------------+----+
          |              |                           |              |
          |              +-------------+-------------+              |
          |                            |                            |
          |   S3 Gateway VPC Endpoint  |   PostgreSQL TLS (:5432)   |
          v                            v                            v
+-------------------+       +---------------------+     +-----------------------+
|   Amazon S3       |       |  Amazon RDS         |     |  Amazon CloudWatch    |
| (Private Bucket)  |       |  PostgreSQL 16      |     |  Logs Agent (JSON)    |
| Presigned GET URL |       |  (Isolated Subnet)  |     |  stdout/stderr stream |
+-------------------+       +---------------------+     +-----------------------+
```

---

## 2. Component Communication Flow

### 2.1 Frontend <-> Backend <-> Database
1. **Browser -> ALB -> Nginx**: Users access `https://shop.example.com`. The Application Load Balancer terminates TLS (`443`) and forwards traffic over HTTP (`80`) to healthy EC2 targets in private subnets, setting `X-Forwarded-Proto: https` and `X-Forwarded-For`.
2. **Nginx Routing**:
   - Static React build assets (`/`, `/assets/*`) are served directly by Nginx (`try_files $uri /index.html`).
   - API traffic (`/api/*`) is proxied to the local PM2 Node.js Express cluster on `127.0.0.1:5000`.
3. **Stateless Auth Across EC2 Nodes**:
   - Express (`app.set('trust proxy', 1)`) authenticates users via signed JWT tokens stored in `HttpOnly`, `SameSite=Lax`, `Secure` cookies (`kova_token`).
   - No sessions or user state are kept in EC2 RAM. Token revocation (on logout, password reset, password change, or admin account suspension) increments `users.token_version` in PostgreSQL. Every EC2 instance validates `payload.tokenVersion === user.tokenVersion`.
4. **PostgreSQL on Amazon RDS**:
   - Sequelize connects over SSL (`DB_SSL=true`) with connection pooling (`max: 20, min: 2`).
   - Critical state transitions (order placement, inventory reservation/decrement, payment capture, failed payment rollback, and customer cancellation) execute inside ACID `sequelize.transaction` blocks with row-level locks (`LOCK.UPDATE`).

### 2.2 Private Amazon S3 Media Pipeline
1. **Zero Hardcoded AWS Keys**: When `STORAGE_DRIVER=s3` and `AWS_ACCESS_KEY_ID` / `AWS_SECRET_ACCESS_KEY` are omitted, `@aws-sdk/client-s3` resolves temporary credentials automatically via the EC2 **IAM Instance Profile** (IMDSv2).
2. **Private VPC Routing**: Private EC2 instances communicate with Amazon S3 over an **S3 Gateway VPC Endpoint** attached to the private subnet route tables—no NAT Gateway bandwidth cost and no public internet traversal for uploads.
3. **Private Bucket & Presigned URLs**:
   - Admin uploads (`POST /api/uploads/product-images`) are validated by MIME type, size limit, and magic-byte inspection before streaming to S3 with AES-256 server-side encryption (`ServerSideEncryption: 'AES256'`).
   - PostgreSQL stores only the object key (`s3_key`, e.g., `products/<uuid>.webp`).
   - Product/order read APIs generate short-lived `GetObjectCommand` presigned URLs (`S3_PRESIGNED_URL_EXPIRES=900` seconds), keeping the S3 bucket completely private (`Block All Public Access = ON`).
   - Deleting a product or gallery image removes the object from S3 via `DeleteObjectCommand`.

### 2.3 Razorpay Payment Verification Pipeline
1. Customer submits checkout -> Backend creates `Order` (`pending`) and `Payment` (`created`) while locking and reserving `Inventory`.
2. Backend initializes the Razorpay order (`POST /api/payments/create-order`) using `RAZORPAY_KEY_ID` & `RAZORPAY_KEY_SECRET` (never trusting client amounts).
3. Client completes Razorpay checkout and forwards `{ orderId, razorpay_order_id, razorpay_payment_id, razorpay_signature }` to `POST /api/payments/verify`.
4. Backend recomputes `HMAC-SHA256(razorpay_order_id + "|" + razorpay_payment_id, RAZORPAY_KEY_SECRET)` using `crypto.timingSafeEqual`.
5. Only upon valid cryptographic verification does the backend atomically mark `Payment` as `captured`, `Order` as `confirmed`/`paid`, commit reserved inventory, increment `sold_count`, and clear the user's cart. Duplicate verify calls are idempotent.
6. Cancelled or failed payments call `POST /api/payments/fail`, atomically returning reserved units to `inventory.stock_quantity`.

---

## 3. Relational Database Schema Overview (16 Tables)

- **Identity & Addresses**: `users`, `addresses`
- **Catalog & Media**: `categories` (self-referencing hierarchy), `products`, `product_images`, `inventory`
- **Shopping & Merchandising**: `carts`, `cart_items`, `wishlists`, `wishlist_items`, `coupons`
- **Transactions & Engagement**: `orders`, `order_items`, `payments`, `reviews`, `newsletter_subscribers`

All tables use UUID primary keys, strict foreign keys, composite unique constraints (e.g., `(cart_id, product_id)`, `(product_id, user_id)` on reviews), performance indexes, and `created_at` / `updated_at` timestamps.

---

## 4. Security & Observability Controls

- **Application Security**: `bcryptjs` (12 salt rounds), HttpOnly cookies, Helmet headers, strict CORS origin allowlist, `express-rate-limit` (stricter on `/api/auth`), Zod request validation, script/XSS sanitization middleware, parameterized Sequelize SQL queries, and `requireAdmin` RBAC enforcement.
- **CloudWatch Logging**: In `NODE_ENV=production`, `src/utils/logger.js` outputs single-line structured JSON with `timestamp`, `level`, `service`, `requestId`, `method`, `path`, `statusCode`, and `durationMs`, ready for ingestion by the CloudWatch Logs agent.
- **Health Probes**: `GET /api/health` executes `sequelize.authenticate()` and returns `200 OK` when healthy or `503 Service Unavailable` when RDS is unreachable, allowing ALB target group automatic instance replacement.
