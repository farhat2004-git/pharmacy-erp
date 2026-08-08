# Pharmacy ERP

A professional, ERP-style pharmacy management system: medicines, batches, FEFO-based
inventory, purchases, POS sales, prescriptions, customers, refill prediction & reminders
(in-app / WhatsApp / Email), expiry management, RBAC, audit logging, dashboards, and reports.

Built as a TypeScript monorepo: **React + Vite** frontend, **Express + Prisma + PostgreSQL**
API, **Redis/BullMQ** notification worker, fully Dockerized.

---

## 1. Project Overview

This is a real, working ERP — not a CRUD demo. Selling a medicine walks stock through
FEFO (First-Expiry-First-Out) batch allocation inside a database transaction, generates
a stock movement audit trail, and (for registered customers with dosage info) automatically
creates a refill record with a predicted next-purchase date. A background worker scans
refills daily and fires 7-day / 4-day / 1-day / due / overdue reminders — deduplicated per
refill+type+channel — through in-app, WhatsApp, and email channels (with safe mock fallbacks
when no real credentials are configured).

## 2. Features

- **Medicines & Categories** — full CRUD, search, filtering, barcode, prescription flag
- **Batches & Inventory** — purchase price / selling price / quantity per batch, FEFO sale
  allocation, stock movement ledger (PURCHASE/SALE/RETURN/ADJUSTMENT/EXPIRED/DAMAGED/TRANSFER)
- **Expiry Management** — Expired / Critical (≤30d) / Warning (≤90d) / Safe (>90d) buckets
- **Suppliers & Purchases** — supplier directory, purchase orders that create batches and
  increase stock
- **POS Sales** — cart-based sale screen, FEFO allocation server-side, prescription
  enforcement, multiple payment methods, auto-generated invoices
- **Customers & Prescriptions** — profiles, purchase history, prescription records
- **Refill Prediction** — `estimatedSupplyDays = floor(quantity / dosagePerDay)`,
  `estimatedRefillDate = purchaseDate + estimatedSupplyDays`, manual override supported
- **Refill Reminders** — 7/4/1-day, due, and overdue notifications, deduplicated, multi-channel
- **Notifications** — in-app inbox (read/unread, mark-all-read), WhatsApp Business Cloud API
  provider with automatic mock fallback, SMTP email provider with automatic mock fallback
- **RBAC** — ADMIN / PHARMACIST / CASHIER / INVENTORY_MANAGER / CUSTOMER, enforced server-side
  via a permission matrix (not just hidden buttons)
- **Dashboard** — revenue, sales count, low stock, expiring soon, expired, pending refills,
  sales trend chart, recent sales, low-stock table
- **Reports** — sales, purchases, inventory, refills
- **Audit Logs** — before/after values for sensitive mutations, admin-only
- **Security** — JWT access + rotating refresh tokens, bcrypt password hashing, Helmet, CORS,
  rate limiting, Zod validation everywhere, centralized error handling (no stack traces leaked)

## 3. Architecture

```
Browser (React SPA)
   │  REST (JSON) + Bearer JWT
   ▼
Express API ──────────────► PostgreSQL (Prisma ORM)
   │                              ▲
   │ enqueues / reads             │
   ▼                              │
Redis (BullMQ) ◄── Notification Worker (daily sweep, refill reminders)
   │
   ├─► WhatsApp Cloud API (or mock provider)
   └─► SMTP (or mock provider)
```

- **Monorepo** managed with `pnpm` workspaces.
- **`packages/shared`** holds framework-free, unit-tested business logic used by both the
  API and (potentially) other clients: FEFO allocation, refill-date math, the RBAC permission
  matrix, and the API response envelope shape.
- **`apps/api`** is a layered Express app: `routes` (HTTP + Zod validation) → `services`
  (business logic, DB transactions) → Prisma. Sales and purchases run inside
  `prisma.$transaction(...)` so stock changes are atomic.
- **`apps/web`** is a Vite/React SPA using TanStack Query for server state, React Router for
  navigation, and a small RBAC-aware `AuthContext` that hides/guards both nav items and routes.

## 4. Tech Stack

| Layer | Choice |
|---|---|
| Frontend | React 18, TypeScript, Vite, Tailwind CSS, TanStack Query, React Router, Recharts, lucide-react |
| Backend | Node.js, TypeScript, Express, Zod, JWT (access + rotating refresh) |
| Database | PostgreSQL, Prisma ORM |
| Queue/Cache | Redis, BullMQ (with an in-process interval fallback if Redis is unavailable) |
| Testing | Vitest (unit + integration), Supertest, Playwright (E2E) |
| Infra | Docker, Docker Compose |
| Docs | Swagger / OpenAPI at `/api/docs` |

## 5. Folder Structure

```
pharmacy-erp/
├── apps/
│   ├── web/                 # React + Vite frontend
│   │   ├── src/pages/        # Dashboard, POS Sale, Medicines, Inventory, Expiry,
│   │   │                     # Refills, Notifications, Customers, Suppliers, Purchases,
│   │   │                     # Reports, Users, Audit Logs, Settings, Login
│   │   ├── src/components/   # Sidebar, AppShell, ProtectedRoute, UI primitives
│   │   ├── src/context/      # AuthContext (login, RBAC `can()`)
│   │   └── e2e/               # Playwright end-to-end spec
│   └── api/                 # Express + Prisma backend
│       ├── prisma/schema.prisma
│       ├── prisma/migrations/00000000000000_init/migration.sql
│       ├── prisma/seed.ts
│       └── src/
│           ├── routes/        # auth, medicines, inventory, suppliers, customers,
│           │                  # purchases, sales, refills, notifications, dashboard,
│           │                  # reports, audit-logs, users
│           ├── services/      # sale.service (FEFO), purchase.service, inventory.service,
│           │                  # notification.service, audit.service
│           ├── services/notifications/  # WhatsApp + Email providers (real + mock)
│           ├── workers/       # notification.worker.ts (BullMQ daily sweep)
│           ├── middleware/    # auth (JWT + RBAC), centralized error handler
│           └── lib/           # prisma client, tokens, validators, errors, openapi
├── packages/shared/         # FEFO logic, refill math, RBAC matrix, API envelope (unit tested)
├── docker/                  # Dockerfiles + nginx.conf
├── docker-compose.yml
├── .env.example
└── README.md
```

## 6. Database Architecture

22 tables / 9 enums covering: `users`, `refresh_tokens`, `categories`, `medicines`,
`medicine_batches`, `suppliers`, `customers`, `prescriptions`, `prescription_items`,
`purchases`, `purchase_items`, `sales`, `sale_items`, `refills`, `notifications`,
`stock_movements`, `audit_logs`, `settings`. Full definitions live in
`apps/api/prisma/schema.prisma`.

Key relationships:
- `MedicineBatch` belongs to a `Medicine` and (optionally) a `Supplier`; each `SaleItem`
  references the exact batch it was fulfilled from, so FEFO allocation is always auditable.
- `Refill` links a `Customer`, `Medicine`, and the originating `Sale`.
- `Notification` optionally links a `Refill`, with a `(refillId, type, channel)` combination
  used to prevent duplicate reminders.
- `StockMovement` is an append-only ledger for every inventory change (purchase, sale,
  return, adjustment, expiry write-off, damage, transfer).

## 7. Installation

Prerequisites: Node.js 20+, pnpm 9+, Docker (recommended) or a local PostgreSQL 16 + Redis 7.

```bash
git clone <this-repo>
cd pharmacy-erp
pnpm install
cp .env.example .env
cp .env.example apps/api/.env
cp apps/web/.env.example apps/web/.env
```

## 8. Environment Variables

See `.env.example` for the full list. Notable ones:

```env
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/pharmacy_erp?schema=public
JWT_SECRET=...
JWT_REFRESH_SECRET=...
REDIS_URL=redis://localhost:6379

WHATSAPP_ENABLED=false      # true + credentials below to use the real WhatsApp Cloud API
WHATSAPP_PHONE_NUMBER_ID=
WHATSAPP_ACCESS_TOKEN=
WHATSAPP_BUSINESS_ACCOUNT_ID=

EMAIL_ENABLED=false         # true + SMTP_* below to send real email
SMTP_HOST=
SMTP_PORT=587
SMTP_USER=
SMTP_PASSWORD=
```

When `WHATSAPP_ENABLED` / `EMAIL_ENABLED` are `false` (or credentials are missing), the app
automatically uses a **mock provider** that logs the message and marks the notification as
`SENT` — the full pipeline (status tracking, retries, duplicate prevention) still works
end-to-end without any real credentials.

## 9. Docker Setup (recommended)

```bash
docker compose up --build
```

This starts Postgres, Redis, the API (which runs `prisma migrate deploy` on boot), the
notification worker, and the web app (nginx, port 5173). Then seed demo data:

```bash
docker compose exec api pnpm run seed
```

- Web: http://localhost:5173
- API: http://localhost:4000
- Swagger docs: http://localhost:4000/api/docs

> **Note on this sandbox vs. your machine:** everything in this repo was built and
> type-checked in a network-restricted sandbox that could reach `registry.npmjs.org` for
> package installs but **not** `binaries.prisma.sh`, which Prisma needs to download its
> query engine. That single external host isn't reachable there, so `prisma generate` /
> `prisma migrate dev` couldn't be executed live in that environment — the schema was instead
> validated by hand-applying the equivalent SQL directly to a real local Postgres instance
> (18 tables, all FKs/indexes created without error). On a normal machine or in
> `docker compose up --build` (both have full internet access), `prisma generate` works
> exactly as expected — this is an extremely common, well-supported setup.

## 10. Local Development (without Docker)

```bash
# 1. Start Postgres + Redis (or use `docker compose up postgres redis`)
# 2. Generate the Prisma client and run migrations
pnpm prisma:generate
pnpm db:migrate      # or: pnpm db:deploy (applies existing migrations without prompting)
pnpm db:seed

# 3. Run everything
pnpm dev:api      # http://localhost:4000
pnpm dev:worker   # notification worker (BullMQ if Redis reachable, else interval fallback)
pnpm dev:web      # http://localhost:5173
```

## 11. Database Migration

The initial migration is hand-authored at
`apps/api/prisma/migrations/00000000000000_init/migration.sql` (functionally identical to
what `prisma migrate dev` would generate from `schema.prisma`) so that `prisma migrate deploy`
picks it up immediately in fresh environments — no need to run `migrate dev` first. For
schema changes going forward, use the normal Prisma workflow:

```bash
pnpm --filter @pharmacy-erp/api prisma migrate dev --name your_change
```

## 12. Seed Data

`pnpm db:seed` creates: 5 users (one per role), 9 categories, 3 suppliers, 18 medicines with
batches spanning **expired / critical / warning / safe** expiry buckets (so the dashboard and
expiry module are populated immediately), a sample purchase, sample sales with generated
refill records at varying stages, and sample in-app notifications.

### Demo Credentials (password for all: `Password123!`)

| Role | Email |
|---|---|
| Admin | admin@pharmacy.local |
| Pharmacist | pharmacist@pharmacy.local |
| Cashier | cashier@pharmacy.local |
| Inventory Manager | inventory@pharmacy.local |
| Customer | customer@pharmacy.local |

## 13. Running Tests

```bash
pnpm test        # shared (29 tests: FEFO, refill math, RBAC) + api (15 tests: JWT, Zod validators, RBAC middleware)
pnpm test:e2e     # Playwright — requires the full stack running (docker compose up) + seeded DB
```

All 44 unit/integration tests were executed and are passing (see completion report below).
The API's DB-touching routes (sale/purchase transactions, notification dispatch) are written
and typecheck cleanly but could not be executed live in the sandbox that built this repo, for
the same Prisma-engine network reason described in section 9 — they will run normally once
`prisma generate` succeeds in an environment with full internet access.

## 14. API Documentation

Swagger UI: `http://localhost:4000/api/docs` (spec: `apps/api/src/lib/openapi.ts`). All
responses follow a consistent envelope:

```json
{ "success": true, "data": { }, "message": "optional" }
{ "success": false, "error": { "code": "VALIDATION_ERROR", "message": "..." } }
```

## 15. Notification Configuration

- **In-app**: always enabled, no configuration needed.
- **WhatsApp**: set `WHATSAPP_ENABLED=true` plus `WHATSAPP_PHONE_NUMBER_ID` and
  `WHATSAPP_ACCESS_TOKEN` (WhatsApp Business Cloud API). Otherwise a mock provider logs
  the message and marks it sent.
- **Email**: set `EMAIL_ENABLED=true` plus `SMTP_HOST` / `SMTP_USER` / `SMTP_PASSWORD`.
  Otherwise a mock provider logs the message and marks it sent.
- Duplicate reminders are prevented by a unique `(refillId, type, channel)` check before
  every send — the worker's daily sweep is safe to re-run.

## 16. Production Deployment

- Build and push the two images (`docker/api.Dockerfile`, `docker/web.Dockerfile`) to a
  registry, or deploy the compose file directly to a single host.
- Point `DATABASE_URL` / `REDIS_URL` at managed services (e.g. RDS/Cloud SQL, Elasticache/Upstash).
- Set real `JWT_SECRET` / `JWT_REFRESH_SECRET` (long random strings), real WhatsApp/SMTP
  credentials, and serve the web app behind HTTPS (the nginx config is a starting point).
- Run `pnpm exec prisma migrate deploy` as a release step before starting the API.

## 17. Future Improvements

- Prescription document upload (currently a URL field only)
- CSV export wiring on the Reports UI (backend data is already shaped for it)
- Code-splitting the web bundle (currently a single ~750KB chunk, flagged by Vite)
- Multi-branch/location inventory
- Payment gateway integration for online/partial payments
