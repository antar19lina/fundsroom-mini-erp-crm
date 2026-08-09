# FundsRoom Mini ERP + CRM

A full-stack Mini ERP + CRM application for managing customers, products, inventory, stock movements, and sales challans with JWT authentication and role-based access control.

## Project Overview

FundsRoom Mini ERP + CRM provides an admin-style business operations portal with:

- JWT-based authentication
- Role-based access control
- Customer CRM management
- Product and inventory management
- Stock movement tracking
- Sales challan management
- Draft and confirmed challans
- Automatic challan numbering
- Stock deduction on challan confirmation
- Insufficient-stock protection
- Search and filtering
- REST APIs
- PostgreSQL database using Prisma ORM

---

## Technology Stack

### Frontend

- React
- Vite
- JavaScript
- CSS
- Fetch API

### Backend

- Node.js
- Express.js
- TypeScript
- JWT
- bcrypt
- REST API

### Database

- PostgreSQL
- Prisma ORM
- Neon/PostgreSQL-compatible database

### Development Tools

- Git
- GitHub
- Postman
- npm

---

# Architecture

```text
React + Vite Frontend
        |
        | HTTP / REST API
        v
Express + TypeScript Backend
        |
        | JWT Authentication / RBAC
        v
Prisma ORM
        |
        v
PostgreSQL Database
