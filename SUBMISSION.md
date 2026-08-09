# Submission checklist — FundsRoom Mini ERP + CRM

## GitHub repository

- **URL:** https://github.com/antar19lina/fundsroom-mini-erp-crm  
- **Branch:** `main`

## Live deployment status

Local setup available; permanent deployment not verified.

- **Live frontend URL:** not verified  
- **Live backend URL:** not verified  
- **Health endpoint (local):** `http://localhost:5000/api/health`

Do not treat any temporary tunnel URLs as permanent hosting.

## Test credentials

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
| Postman collection | [`docs/FundsRoom-API.postman_collection.json`](./docs/FundsRoom-API.postman_collection.json) |
| Screen recording | not present in this repository |

## Architecture summary

React admin UI → Express/TypeScript REST API (JWT + RBAC) → Prisma → PostgreSQL.

Modules: Auth/roles, Customers CRM (search/detail/follow-ups), Products/inventory + stock movement log, Sales challans (draft/confirm/cancel with product snapshots and non-negative stock).

## Known limitations

- Permanent cloud deployment URLs are not verified here.
- Optional bonuses (invoice PDF, S3 product images, AWS) are not implemented.
- Frontend uses a single `App.jsx` admin shell (no React Router).
