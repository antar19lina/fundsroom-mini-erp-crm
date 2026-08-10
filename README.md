# FundsRoom — Mini ERP + CRM Operations Portal

Full-stack wholesale / distribution operations portal for internal teams (Sales, Warehouse, Accounts, Admin).

This repository is the project documentation and source for the Full Stack Developer case study:

- Authentication with JWT and role-based access
- Customer CRM
- Product & inventory with stock movement log
- Sales challans with stock safety rules
- REST APIs, Postman collection, and local + free-tier deployment docs

**Repository:** [https://github.com/antar19lina/fundsroom-mini-erp-crm](https://github.com/antar19lina/fundsroom-mini-erp-crm)

### Live URLs (verified)

| Item | URL |
|------|-----|
| Frontend | https://fundsroom-mini-erp-crm.vercel.app |
| Backend | https://fundsroom-api-wszk.onrender.com |
| Health | https://fundsroom-api-wszk.onrender.com/api/health |
| API base | https://fundsroom-api-wszk.onrender.com/api |
| Database | Neon Postgres project `fundsroom-erp-crm` |

---

## Table of contents

1. [Architecture](#architecture)
2. [Tech stack](#tech-stack)
3. [Features](#features)
4. [Repository structure](#repository-structure)
5. [Prerequisites](#prerequisites)
6. [Environment variables](#environment-variables)
7. [Database setup](#database-setup)
8. [Backend setup](#backend-setup)
9. [Frontend setup](#frontend-setup)
10. [How to run locally](#how-to-run-locally)
11. [Seed / demo users](#seed--demo-users)
12. [API overview](#api-overview)
13. [Postman collection](#postman-collection)
14. [Deployment](#deployment)
15. [Business rules](#business-rules)
16. [Assumptions](#assumptions)
17. [Known limitations](#known-limitations)

---

## Architecture

```text
┌─────────────────────┐
│  React Admin UI     │
│  (Vite Frontend)    │
└──────────┬──────────┘
           │ REST JSON + Bearer JWT
           ▼
┌─────────────────────┐
│  Express API        │
│  Node.js + TS       │
│  Auth / RBAC / CRUD │
└──────────┬──────────┘
           │ Prisma ORM
           ▼
┌─────────────────────┐
│  PostgreSQL         │
└─────────────────────┘
```

### Short explanation

| Layer | Responsibility |
|-------|----------------|
| Frontend | Login, dashboard, customers, products, stock log, sales challans |
| Backend | JWT auth, role checks, validation, business rules, REST endpoints |
| Database | Users, customers, follow-ups, products, stock movements, challans |

### Roles

| Role | Typical access |
|------|----------------|
| `ADMIN` | Full access |
| `SALES` | Customers, challans, product view |
| `WAREHOUSE` | Products, stock movements |
| `ACCOUNTS` | Read customers/products/challans; cancel challan |

---

## Tech stack

### Backend
- Node.js
- TypeScript
- Express.js
- Prisma ORM
- PostgreSQL
- JWT (`jsonwebtoken`)
- bcrypt password hashing

### Frontend
- React
- Vite
- HTML / CSS / JavaScript
- Responsive admin-style UI

### Tooling / docs
- Prisma migrations
- Seed script for demo users
- Postman collection
- Render Blueprint (`render.yaml`)
- Vercel config (`frontend/vercel.json`)

---

## Features

### 1. Authentication & roles
- Login with email + password
- JWT returned on success
- Protected API routes
- Role-based authorization

### 2. Customer CRM
Each customer supports:
- Name, mobile, email
- Business name
- GST number (optional)
- Type: Retail / Wholesale / Distributor
- Address
- Status: Lead / Active / Inactive
- Follow-up date, notes

Supported actions:
- Add / edit / search
- Customer detail view
- Follow-up notes

### 3. Product & inventory
Each product supports:
- Name, SKU, category
- Unit price
- Current stock
- Minimum stock alert
- Warehouse / location

Supported actions:
- Add / edit product
- Stock IN / OUT movement
- Movement log (product, quantity, type, reason, created by, timestamp)

### 4. Sales challans
- Select customer
- Add multiple products with quantities
- Auto-generated challan number (`CH-00001`, …)
- Status: Draft / Confirmed / Cancelled
- Stores product snapshot (name, SKU, unit price), not only product ID
- Confirm reduces stock
- Stock never goes negative
- Insufficient stock returns HTTP `409` with a clear error

---

## Repository structure

```text
fundsroom-mini-erp-crm/
├── backend/
│   ├── prisma/
│   │   ├── migrations/          # Database migrations
│   │   └── schema.prisma        # Data model
│   ├── src/
│   │   ├── server.ts            # Express API
│   │   └── seed.ts              # Demo users + sample data
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── App.jsx              # Admin UI
│   │   └── ...
│   ├── vercel.json
│   ├── .env.example
│   └── package.json
├── postman/
│   └── Mini_ERP_CRM_API.postman_collection.json
├── docs/
│   └── FundsRoom-API.postman_collection.json
├── render.yaml                  # Render Blueprint (API + Postgres)
├── README.md                    # This documentation
└── SUBMISSION.md                # Submission checklist
```

---

## Prerequisites

- Node.js **20+**
- npm
- PostgreSQL **14+** (local) **or** a free hosted Postgres (Neon / Supabase / Render)

---

## Environment variables

Never commit real secrets. Use the example files:

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

### Backend (`backend/.env`)

| Variable | Required | Description | Example |
|----------|----------|-------------|---------|
| `DATABASE_URL` | Yes | PostgreSQL connection string | `postgresql://USER:PASSWORD@HOST:5432/fundsroom?schema=public` |
| `JWT_SECRET` | Yes | Secret used to sign JWTs | long random string |
| `PORT` | No | API port | `5000` |
| `CORS_ORIGIN` | No | Allowed frontend origin(s), comma-separated | `http://localhost:5173` |

### Frontend (`frontend/.env`)

| Variable | Required | Description | Example |
|----------|----------|-------------|---------|
| `VITE_API_URL` | Yes | Backend API base URL | `http://localhost:5000/api` |

---

## Database setup

1. Create a PostgreSQL database named e.g. `fundsroom`.
2. Put the connection string in `backend/.env` as `DATABASE_URL`.
3. From `backend/`:

```bash
npm install
npx prisma generate
npx prisma migrate deploy
npm run seed
```

Equivalent helper:

```bash
npm run db:setup
```

This applies migrations and seeds demo users / sample data.

---

## Backend setup

```bash
cd backend
cp .env.example .env
# Edit DATABASE_URL and JWT_SECRET

npm install
npx prisma generate
npx prisma migrate deploy
npm run seed
npm run dev
```

| Item | URL |
|------|-----|
| API server | `http://localhost:5000` |
| Health check | `GET http://localhost:5000/api/health` |
| API base | `http://localhost:5000/api` |

Production-style start:

```bash
npm start
```

---

## Frontend setup

```bash
cd frontend
cp .env.example .env
# Ensure VITE_API_URL=http://localhost:5000/api

npm install
npm run dev
```

| Item | URL |
|------|-----|
| Admin UI | `http://localhost:5173` |

Build for production:

```bash
npm run build
npm run preview
```

---

## How to run locally

End-to-end local flow:

1. Start PostgreSQL and set `backend/.env`.
2. In `backend/`: install → migrate → seed → `npm run dev`.
3. In `frontend/`: install → `npm run dev`.
4. Open `http://localhost:5173`.
5. Login with a seeded role (below).
6. Optional: import Postman collection and call `http://localhost:5000/api`.

---

## Seed / demo users

Created by `backend/src/seed.ts` (`npm run seed`):

| Role | Email | Password |
|------|-------|----------|
| Admin | `admin@fundsroom.com` | `Admin@123` |
| Sales | `sales@fundsroom.com` | `Sales@123` |
| Warehouse | `warehouse@fundsroom.com` | `Warehouse@123` |
| Accounts | `accounts@fundsroom.com` | `Accounts@123` |

Sample customers and products are also seeded for quick demos.

---

## API overview

All business routes (except login/health) require:

```http
Authorization: Bearer <JWT>
```

### Auth
| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/api/auth/login` | Login → `{ token, user }` |
| `GET` | `/api/auth/me` | Current user profile |

### Customers
| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/api/customers` | List (search/filter + pagination) |
| `GET` | `/api/customers/:id` | Detail + follow-ups |
| `POST` | `/api/customers` | Create |
| `PUT` | `/api/customers/:id` | Update |
| `POST` | `/api/customers/:id/follow-ups` | Add follow-up note |

### Products & stock
| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/api/products` | List (search/filter + pagination) |
| `GET` | `/api/products/:id` | Detail + recent movements |
| `POST` | `/api/products` | Create |
| `PUT` | `/api/products/:id` | Update |
| `POST` | `/api/products/:id/stock` | Stock IN/OUT |
| `GET` | `/api/products/movements` | Stock movement log |

### Sales challans
| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/api/challans` | List |
| `GET` | `/api/challans/:id` | Detail |
| `POST` | `/api/challans` | Create (`DRAFT` or `CONFIRMED`) |
| `POST` | `/api/challans/:id/confirm` | Confirm draft → reduce stock |
| `POST` | `/api/challans/:id/cancel` | Cancel (restores stock if confirmed) |

### Health / dashboard
| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/api/health` | Service health |
| `GET` | `/api/dashboard` | Summary stats |

Query helpers used by list endpoints:
- `search`
- `status` / `type` / `category` / `lowStock` where applicable
- `page`, `limit` (pagination)

Example login:

```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@fundsroom.com","password":"Admin@123"}'
```

---

## Postman collection

Primary collection (use this for submission / API documentation):

[`postman/Mini_ERP_CRM_API.postman_collection.json`](./postman/Mini_ERP_CRM_API.postman_collection.json)

### How to use
1. Import the file into Postman.
2. Collection variables:
   - `baseUrl` → `https://fundsroom-api-wszk.onrender.com` (or `http://localhost:5000` for local)
   - `token` → filled automatically by the **Login** request test script
3. Run **Login** first.
4. Run authenticated requests (customers, products, stock, challans).

Included requests:
- Health check
- Login
- Authenticated customer GET
- Create / update customer
- Products GET / create
- Stock movement
- Get / create / confirm challan
- Insufficient-stock error case

---

## Deployment

AWS deployment is **optional/bonus** per the assignment. Free hosting is used for this submission.

### Current production stack (verified)

| Layer | Provider | URL / resource |
|-------|----------|----------------|
| Frontend | Vercel | https://fundsroom-mini-erp-crm.vercel.app |
| Backend | Render (`fundsroom-api`) | https://fundsroom-api-wszk.onrender.com |
| Database | Neon (`fundsroom-erp-crm`) | PostgreSQL (connection string in Render env only) |

Health check: `GET https://fundsroom-api-wszk.onrender.com/api/health` → `{"status":"ok",...}`

### Recommended free stack

| Layer | Options |
|-------|---------|
| Frontend | Vercel, Netlify, Render Static |
| Backend | Render, Railway, Fly.io |
| Database | Neon, Supabase, Render Postgres |

### Backend on Render (Blueprint included)

File: [`render.yaml`](./render.yaml)

This deployment uses:
- Root directory: `backend`
- Build: `npm install && npx prisma generate && npx prisma migrate deploy`
- Start: `npm start`
- Health check: `/api/health`
- Env: `DATABASE_URL` (Neon), `JWT_SECRET`, `CORS_ORIGIN` (Vercel URL), `PORT=10000`, `NODE_ENV=production`

To recreate from Blueprint:
1. Open Render → **New** → **Blueprint**.
2. Connect `antar19lina/fundsroom-mini-erp-crm`.
3. Point `DATABASE_URL` at Neon (or use the Blueprint Postgres) and set `CORS_ORIGIN` to the frontend URL.

### Frontend on Vercel

File: [`frontend/vercel.json`](./frontend/vercel.json)

Production settings used:
- Root directory: `frontend`
- Build: `npm run build`
- Output: `dist`
- Env: `VITE_API_URL=https://fundsroom-api-wszk.onrender.com/api`
- Node.js: `22.x`

### How environment variables are managed in deploy
- Secrets stay in the host dashboard (Render / Vercel / Neon).
- Do **not** commit `.env` files.
- Only `.env.example` files are versioned as templates.

---

## Business rules

1. Confirming a challan reduces stock inside a database transaction.
2. Stock cannot become negative.
3. Insufficient stock returns a clear API error (`409`).
4. Challan line items store product snapshot fields (`productName`, `productSku`, `unitPrice`).
5. Cancelling a **confirmed** challan restores stock and writes an IN movement.
6. Protected APIs require a valid JWT; role checks enforce permissions.

---

## Assumptions

- One logical warehouse model using product `warehouse` / `location` strings (not multi-warehouse entities).
- Product unit price field name in DB/API is `price`; stock field is `stock`; min alert is `minimumStock`.
- Assignment stock movement types used in the UI/API flow are `IN` and `OUT`.
- Optional bonuses (invoice PDF export, AWS S3 image upload, full AWS infra) are not required for the core submission.

---

## Known limitations

- Free-tier Render instances may sleep / cold-start after idle periods.
- Frontend is a single-page admin shell (no React Router).
- Bonus features (Docker Compose, GitHub Actions CD, invoice PDF, S3 uploads, AWS) are not implemented unless added later.

---

## Live Submission & Verification

The application has been deployed and verified using free-tier cloud services.

### Production URLs

| Component             | Verified URL                                          |
| --------------------- | ----------------------------------------------------- |
| **Frontend**          | https://fundsroom-mini-erp-crm.vercel.app             |
| **Backend API**       | https://fundsroom-api-wszk.onrender.com               |
| **API Base**          | https://fundsroom-api-wszk.onrender.com/api           |
| **Health Check**      | https://fundsroom-api-wszk.onrender.com/api/health    |
| **GitHub Repository** | https://github.com/antar19lina/fundsroom-mini-erp-crm |

### Production Database

**Neon PostgreSQL** — `fundsroom-erp-crm`

The production database has been migrated and seeded. Database credentials and other secrets are managed through the hosting provider environment variables and are not committed to the repository.

### Demo Login Credentials

| Role      | Email                     | Password        |
| --------- | ------------------------- | --------------- |
| Admin     | `admin@fundsroom.com`     | `Admin@123`     |
| Sales     | `sales@fundsroom.com`     | `Sales@123`     |
| Warehouse | `warehouse@fundsroom.com` | `Warehouse@123` |
| Accounts  | `accounts@fundsroom.com`  | `Accounts@123`  |

### Production Verification

The deployed application was verified for:

* JWT authentication and login
* Role-based access control
* Admin, Sales, Warehouse and Accounts roles
* Customer creation, editing, searching and follow-ups
* Product creation and editing
* Stock IN / OUT operations
* Stock movement history
* Sales challan creation
* Draft and Confirmed challans
* Automatic challan number generation
* Stock reduction after challan confirmation
* Insufficient-stock protection with HTTP `409`
* Product snapshot data in challans
* Frontend-to-backend connectivity
* REST API health check
* Postman API collection

### API Documentation

The primary Postman collection included with the project is:

`postman/Mini_ERP_CRM_API.postman_collection.json`

It contains authentication, customer, product, inventory, stock movement and sales challan API requests, including the insufficient-stock validation scenario.

### Assignment Submission Checklist

* [x] GitHub repository
* [x] Live frontend deployment
* [x] Live backend API deployment
* [x] Production PostgreSQL database
* [x] JWT authentication
* [x] Role-based access control
* [x] Customer CRM module
* [x] Product and inventory module
* [x] Stock movement tracking
* [x] Sales challan module
* [x] REST APIs
* [x] Input validation and HTTP error handling
* [x] Stock safety business rules
* [x] Postman collection
* [x] README documentation
* [x] Production deployment verification

### Bonus Features

The following assignment bonus features were not implemented:

* AWS infrastructure deployment
* AWS S3 product image upload
* Invoice PDF export
* Docker setup
* GitHub Actions deployment

AWS deployment is optional according to the assignment requirements.

---

## License

Student / assignment project — for evaluation use.

