# Submission checklist — FundsRoom Mini ERP + CRM

## GitHub repository

- **URL:** https://github.com/antar19lina/fundsroom-mini-erp-crm  
- **Branch:** `main`

## Live deployment status

**Deployed and verified (Neon + Render + Vercel).**

| Item | URL |
|------|-----|
| Frontend | https://fundsroom-mini-erp-crm.vercel.app |
| Backend API | https://fundsroom-api-wszk.onrender.com |
| Health | https://fundsroom-api-wszk.onrender.com/api/health |
| API base | https://fundsroom-api-wszk.onrender.com/api |
| Database | Neon Postgres (`fundsroom-erp-crm`) |

Verified live checks: health `200`, login for all four roles, customers/products, stock IN, challan confirm, insufficient-stock `409`.

## Test credentials (from seed)

| Role | Email | Password |
|------|-------|----------|
| Admin | `admin@fundsroom.com` | `Admin@123` |
| Sales | `sales@fundsroom.com` | `Sales@123` |
| Warehouse | `warehouse@fundsroom.com` | `Warehouse@123` |
| Accounts | `accounts@fundsroom.com` | `Accounts@123` |

## Documentation & API artifacts

| Item | Location |
|------|----------|
| README | [`README.md`](./README.md) |
| Postman collection | [`postman/Mini_ERP_CRM_API.postman_collection.json`](./postman/Mini_ERP_CRM_API.postman_collection.json) |
| Render Blueprint | [`render.yaml`](./render.yaml) |
| Vercel config | [`frontend/vercel.json`](./frontend/vercel.json) |
| Screen recording | not present |

## Architecture summary

React admin UI → Express/TypeScript REST API (JWT + RBAC) → Prisma → PostgreSQL.

Modules: Auth/roles, Customers CRM (search/detail/follow-ups), Products/inventory + stock movement log, Sales challans (draft/confirm/cancel with product snapshots and non-negative stock).

## Known limitations

- Optional bonuses (invoice PDF, S3 product images, AWS) are not implemented.
- Frontend uses a single `App.jsx` admin shell (no React Router).
- Free-tier hosts (Render) may cold-start after idle periods.
