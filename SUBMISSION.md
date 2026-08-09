# Submission checklist — FundsRoom Mini ERP + CRM

## GitHub repository

- **URL:** https://github.com/antar19lina/fundsroom-mini-erp-crm  
- **Branch:** `main`

## Live deployment status

**Local setup available; permanent deployment not verified.**

Deployment requires connecting this repository to a free hosting provider (see README).  
No live frontend/backend URLs are claimed here.

- Health endpoint (local): `http://localhost:5000/api/health`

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

- Permanent cloud deployment URLs are not verified in this agent environment.
- Optional bonuses (invoice PDF, S3 product images, AWS) are not implemented.
- Frontend uses a single `App.jsx` admin shell (no React Router).
