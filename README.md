Yep — copy **everything inside this block** directly into `README.md`:

````markdown
# FundsRoom Mini ERP + CRM

## Project Documentation

FundsRoom Mini ERP + CRM is a full-stack ERP and CRM application for managing customers, products, inventory, stock movements, and sales challans.

The application provides JWT-based authentication and role-based access control for Admin, Sales, Warehouse, and Accounts users.

---

## 1. Project Objectives

The main objectives of the project are:

- Secure user authentication using JWT
- Role-based access control
- Customer relationship management
- Product and inventory management
- Stock movement tracking
- Sales challan management
- Automatic challan number generation
- Prevention of negative inventory
- Product snapshot storage in challans
- REST APIs with validation and proper HTTP status codes
- Postman API testing
- Clean admin-style frontend interface

---

## 2. Authentication and Roles

The application uses JWT-based authentication.

Supported roles:

| Role | Responsibility |
|---|---|
| ADMIN | Full administrative access |
| SALES | Customer and sales challan operations |
| WAREHOUSE | Product and inventory operations |
| ACCOUNTS | Access to relevant business records |

Protected API endpoints require a valid JWT token.

Role-based middleware prevents users from performing unauthorized operations.

---

## 3. Customer CRM Module

The Customer CRM module provides customer management functionality.

### Customer Information

- Customer name
- Mobile number
- Email
- Business name
- GST number
- Customer type
- Address
- Status
- Follow-up date
- Notes

### Customer Types

- Retail
- Wholesale
- Distributor

### Customer Status

- Lead
- Active
- Inactive

### Features

- Add customer
- Edit customer
- Search customer
- View customer details
- Add follow-up notes
- Filter customer records

---

## 4. Product and Inventory Module

The Product and Inventory module manages products and stock.

### Product Information

- Product name
- SKU/code
- Category
- Unit price
- Current stock
- Minimum stock alert quantity
- Warehouse/location

### Features

- Add product
- Edit product
- Search products
- Stock IN
- Stock OUT
- Stock adjustment
- Stock movement history

### Stock Movement

Stock movements track:

- Product
- Quantity
- Movement type
- Reason/reference
- Timestamp
- User information where applicable

Supported movement types:

- IN
- OUT
- ADJUSTMENT

---

## 5. Sales Challan Module

The Sales Challan module allows users to create and manage sales challans.

### Challan Information

- Challan number
- Customer
- Products
- Total quantity
- Status
- Created by
- Created date

### Challan Status

- Draft
- Confirmed
- Cancelled

### Challan Workflow

1. Select a customer.
2. Select one or more products.
3. Enter the required quantities.
4. Create the challan.
5. Save it as Draft or confirm it.
6. When confirmed, product stock is reduced.
7. If stock is insufficient, the transaction is rejected.

### Product Snapshot

Each challan stores product snapshot information:

- Product name
- Product SKU
- Unit price

This preserves the product information used at the time of the transaction.

---

## 6. Business Logic

### Automatic Challan Number

Challan numbers are generated automatically.

Example:

```text
CH-00001
CH-00002
CH-00003
````

### Stock Reduction

When a challan is confirmed, the quantity of each product is deducted from inventory.

### Negative Stock Prevention

The system checks available stock before confirming a challan.

If the requested quantity is greater than the available stock, the operation is rejected.

Example:

```json
{
  "error": "Insufficient stock"
}
```

The API returns HTTP `409 Conflict` for insufficient-stock conditions.

### Transaction Safety

Inventory updates and stock movement records are handled using database transactions to prevent partial updates.

---

## 7. REST API

The backend provides REST APIs using Express and TypeScript.

### Authentication

```text
POST /api/auth/login
```

Used to authenticate a user and obtain a JWT token.

### Customers

```text
GET    /api/customers
POST   /api/customers
PUT    /api/customers/:id
GET    /api/customers/:id
POST   /api/customers/:id/follow-ups
```

### Products

```text
GET    /api/products
POST   /api/products
PUT    /api/products/:id
POST   /api/products/:id/stock
GET    /api/products/movements
```

### Challans

```text
GET    /api/challans
POST   /api/challans
POST   /api/challans/:id/confirm
POST   /api/challans/:id/cancel
```

### Health Check

```text
GET /api/health
```

Example response:

```json
{
  "status": "ok",
  "service": "FundsRoom ERP API"
}
```

---

## 8. API Validation and Error Handling

The API validates input before database operations.

Validation includes:

* Required customer fields
* Product SKU
* Product price
* Stock quantity
* Challan items
* Customer existence
* Product existence
* Available stock

HTTP status codes are used appropriately.

| Status | Meaning                            |
| ------ | ---------------------------------- |
| 200    | Successful request                 |
| 201    | Resource created                   |
| 400    | Invalid request                    |
| 401    | Authentication required or invalid |
| 403    | Insufficient permissions           |
| 404    | Resource not found                 |
| 409    | Business conflict                  |
| 500    | Server error                       |

---

## 9. Search and Filtering

Search and filtering are implemented for relevant list APIs.

Examples:

* Search customers by name, email, or mobile number
* Search products by name or SKU
* Filter customers by type/status
* Pagination where applicable

---

## 10. System Architecture

```text
                 React + Vite Frontend
                          |
                          | REST API + JWT
                          |
                          v
                Express + TypeScript API
                          |
                          | Prisma ORM
                          |
                          v
                    PostgreSQL
```

---

## 11. Technology Stack

### Frontend

* React
* Vite
* JavaScript
* CSS

### Backend

* Node.js
* Express
* TypeScript
* JWT
* bcrypt

### Database

* PostgreSQL
* Prisma ORM

### API Testing

* Postman

### Version Control

* Git
* GitHub

---

## 12. Project Structure

```text
fundsroom-mini-erp-crm/
│
├── backend/
│   ├── prisma/
│   ├── src/
│   ├── generated/
│   ├── package.json
│   └── .env.example
│
├── frontend/
│   ├── src/
│   ├── public/
│   └── package.json
│
├── postman/
│   └── Mini_ERP_CRM_API.postman_collection.json
│
├── docs/
│
├── README.md
└── SUBMISSION.md
```

---

## 13. Database

The application uses PostgreSQL with Prisma ORM.

Main database entities include:

* User
* Customer
* Product
* StockMovement
* Challan
* ChallanItem
* FollowUpNote

Database relationships are defined using Prisma.

Challan items store product snapshot information to preserve historical transaction data.

Database migrations are located at:

```text
backend/prisma/migrations/
```

---

## 14. Frontend

The frontend provides an admin-style interface.

Main sections include:

* Login
* Dashboard
* Customers
* Products
* Stock
* Stock Movement Log
* Sales Challans

The frontend communicates with the backend through REST APIs using JWT authentication.

---

## 15. Environment Variables

Environment-specific configuration is stored using `.env`.

Example:

```env
DATABASE_URL=your_postgresql_connection_string
JWT_SECRET=your_jwt_secret
PORT=5000
```

Real secrets must not be committed to GitHub.

The project provides `.env.example` as a configuration reference.

---

## 16. Local Setup

### Clone Repository

```bash
git clone https://github.com/antar19lina/fundsroom-mini-erp-crm.git
cd fundsroom-mini-erp-crm
```

### Backend Setup

```bash
cd backend
npm install
```

Create a `.env` file using `.env.example`.

Generate Prisma client:

```bash
npx prisma generate
```

Run database migrations:

```bash
npx prisma migrate dev
```

Seed demo users:

```bash
npm run seed
```

Start the backend:

```bash
npm run dev
```

Backend URL:

```text
http://localhost:5000
```

Health endpoint:

```text
http://localhost:5000/api/health
```

### Frontend Setup

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

The Vite terminal will display the frontend URL.

---

## 17. Test Credentials

The following demo accounts are available:

| Role      | Email                                                     | Password      |
| --------- | --------------------------------------------------------- | ------------- |
| Admin     | [admin@fundsroom.com](mailto:admin@fundsroom.com)         | Admin@123     |
| Sales     | [sales@fundsroom.com](mailto:sales@fundsroom.com)         | Sales@123     |
| Warehouse | [warehouse@fundsroom.com](mailto:warehouse@fundsroom.com) | Warehouse@123 |
| Accounts  | [accounts@fundsroom.com](mailto:accounts@fundsroom.com)   | Accounts@123  |

These accounts are intended for assignment/demo testing.

---

## 18. Postman Collection

The Postman collection is available at:

```text
postman/Mini_ERP_CRM_API.postman_collection.json
```

It contains requests for:

* Health check
* Login
* Customer APIs
* Product APIs
* Stock movements
* Challan creation
* Challan confirmation
* Insufficient-stock testing

### Postman Testing

1. Import the collection into Postman.
2. Configure the API base URL.
3. Run the login request.
4. Obtain the JWT token.
5. Use the token for authenticated requests.
6. Test customer, product, stock, and challan APIs.

---

## 19. Testing Performed

The following core functionality was tested:

### Authentication

* Admin login
* Sales login
* Warehouse login
* Accounts login
* Unauthorized API access

### Customer Management

* Create customer
* Update customer
* Search customer
* View customer
* Add follow-up notes

### Product Management

* Create product
* Update product
* Search product
* Stock IN
* Stock OUT
* Stock movement history

### Sales Challans

* Create Draft challan
* Confirm challan
* Reduce stock after confirmation
* Prevent negative stock
* Reject insufficient-stock transactions
* Cancel challan

### Build

The frontend production build was tested successfully.

---

## 20. Deployment

The application is structured for deployment using free-tier hosting services.

### Frontend

Possible platforms:

* Vercel
* Netlify
* Render Static Site

### Backend

Possible platforms:

* Render
* Railway
* Fly.io

### Database

Possible platforms:

* Neon
* Supabase
* Render PostgreSQL

AWS deployment is optional according to the assignment and is therefore not required for the core implementation.

---

## 21. Security

Security measures implemented include:

* JWT authentication
* Password hashing using bcrypt
* Role-based authorization
* Protected API endpoints
* Environment-based secret management
* Input validation
* Proper HTTP status codes
* Database transactions for inventory operations

Real database credentials and secrets are not stored in source control.

---

## 22. Assumptions

* PostgreSQL is used as the application database.
* JWT authentication is used as permitted by the assignment.
* Demo users are created through the seed script.
* AWS deployment is optional.
* The application focuses on the ERP/CRM requirements specified in the assignment.

---

## 23. Known Limitations

* Advanced accounting and payment workflows are outside the current scope.
* AWS deployment is not required for the core implementation.
* Invoice PDF generation is an optional bonus feature.
* AWS S3 product-image upload is an optional bonus feature.
* Production monitoring and advanced audit infrastructure are outside the assignment scope.

---

## 24. Assignment Deliverables

The repository contains:

* React frontend
* Express/TypeScript backend
* PostgreSQL database configuration
* Prisma schema
* Database migrations
* Database seed
* JWT authentication
* Role-based access control
* Customer CRM module
* Product and inventory module
* Sales challan module
* REST APIs
* Postman collection
* Project documentation
* Deployment configuration

---

## 25. Repository

GitHub Repository:

[https://github.com/antar19lina/fundsroom-mini-erp-crm](https://github.com/antar19lina/fundsroom-mini-erp-crm)

Branch:

```text
main
```

---

## Author

**Antarlina Balmiki**

GitHub:

[https://github.com/antar19lina](https://github.com/antar19lina)

```
```
