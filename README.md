# FundsRoom Mini ERP + CRM

Wholesale/distribution operations portal with JWT role-based access, customer CRM, product inventory + stock movement logs, and sales challans.

## Architecture

```
frontend (React + Vite)
        │  REST + JWT
        ▼
backend (Node.js + Express + TypeScript)
        │  Prisma ORM
        ▼
PostgreSQL
```

## Tech stack

- Backend: Node.js, Express, TypeScript, Prisma, PostgreSQL, JWT, bcrypt
- Frontend: React, Vite, JavaScript
- Database: PostgreSQL
- API docs: Postman collection in `docs/`

## Repository structure

```
backend/          Express API + Prisma schema/migrations/seed
frontend/         React admin UI
docs/             Postman collection
README.md
SUBMISSION.md
```

## Test credentials

| Role | Email | Password |
|------|-------|----------|
| Admin | `admin@fundsroom.com` | `Admin@123` |
| Sales | `sales@fundsroom.com` | `Sales@123` |
| Warehouse | `warehouse@fundsroom.com` | `Warehouse@123` |
| Accounts | `accounts@fundsroom.com` | `Accounts@123` |

## Environment variables

Copy examples (never commit real secrets):

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

**Backend**

| Variable | Purpose |
|----------|---------|
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_SECRET` | JWT signing secret |
| `PORT` | API port (default `5000`) |
| `CORS_ORIGIN` | Allowed frontend origin(s) |

**Frontend**

| Variable | Purpose |
|----------|---------|
| `VITE_API_URL` | API base URL, e.g. `http://localhost:5000/api` |

## Database setup

1. Create a PostgreSQL database (local or Neon/Supabase/Render).
2. Put the connection string in `backend/.env` as `DATABASE_URL`.
3. From `backend/`:

```bash
npm install
npx prisma generate
npx prisma migrate deploy
npm run seed
```

## Backend setup

```bash
cd backend
cp .env.example .env   # then edit values
npm install
npx prisma generate
npx prisma migrate deploy
npm run seed
npm run dev
```

API: `http://localhost:5000`  
Health: `GET /api/health`

## Frontend setup

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

UI: `http://localhost:5173`

## How to run locally

1. Start PostgreSQL and configure `backend/.env`.
2. Run migrations + seed (creates demo users).
3. Start backend (`npm run dev` in `backend`).
4. Start frontend (`npm run dev` in `frontend`).
5. Login with any role credential above.

## API information

Main endpoints:

- `POST /api/auth/login`
- `GET /api/auth/me`
- `GET /api/dashboard`
- `GET/POST /api/customers`
- `GET/PUT /api/customers/:id`
- `POST /api/customers/:id/follow-ups`
- `GET/POST /api/products`
- `PUT /api/products/:id`
- `POST /api/products/:id/stock`
- `GET /api/products/movements`
- `GET/POST /api/challans`
- `POST /api/challans/:id/confirm`
- `POST /api/challans/:id/cancel`

List endpoints support search/filter and pagination (`page`, `limit`).

## Postman

Import [`docs/FundsRoom-API.postman_collection.json`](./docs/FundsRoom-API.postman_collection.json).

- Collection variable `baseUrl` defaults to `http://localhost:5000`
- Run **Authentication → Login** to populate `token`

## Deployment instructions

Permanent free-tier options:

1. Database: Neon / Supabase / Render Postgres
2. Backend: Render / Railway / Fly.io (`backend` root, start with migrate + seed + `npm start`)
3. Frontend: Vercel / Netlify (`frontend` root, set `VITE_API_URL`)

Local setup is fully supported. Permanent cloud deployment is **not verified in this repository** unless live URLs are later added to `SUBMISSION.md` after a successful deploy.

## Assumptions

- Product unit price is stored as `price`; current stock as `stock`; min alert as `minimumStock`.
- Warehouse/location are string fields on the product (single-location model).
- Stock movement types used by the assignment flow are `IN` and `OUT` (`ADJUSTMENT` remains in schema for compatibility).
- Invoice PDF / S3 image upload are optional bonuses and not implemented.

## Known limitations

- Permanent live hosting URLs are not verified in this repo by default.
- Frontend is a single-page admin UI (no React Router).
- Low-stock product filtering for `lowStock=true` is applied after fetch for accuracy against `minimumStock`.
