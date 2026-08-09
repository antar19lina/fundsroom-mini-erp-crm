# \# FundsRoom Mini ERP + CRM

# 

# A mini ERP + CRM application for managing customers, products, inventory, stock movements, and sales challans with JWT-based authentication and role-based access control.

# 

# \## Features

# 

# \### Authentication \& Roles

# 

# The application supports four roles:

# 

# \- ADMIN

# \- SALES

# \- WAREHOUSE

# \- ACCOUNTS

# 

# Demo credentials:

# 

# | Role | Email | Password |

# |---|---|---|

# | Admin | admin@fundsroom.com | Admin@123 |

# | Sales | sales@fundsroom.com | Sales@123 |

# | Warehouse | warehouse@fundsroom.com | Warehouse@123 |

# | Accounts | accounts@fundsroom.com | Accounts@123 |

# 

# Passwords are stored using bcrypt hashing.

# 

# \---

# 

# \## Customer CRM

# 

# The customer module supports:

# 

# \- Create customers

# \- Edit customers

# \- Search customers

# \- View customer records

# \- Customer name

# \- Email

# \- Phone

# \- Address

# \- Created and updated timestamps

# 

# Customer creation and editing are restricted to Admin and Sales roles.

# 

# \---

# 

# \## Product \& Inventory Management

# 

# The product and inventory module supports:

# 

# \- Create products

# \- Product SKU

# \- Product name

# \- Product description

# \- Unit price

# \- Current stock

# \- Search by SKU or product name

# \- Initial stock tracking

# \- Stock IN

# \- Stock OUT

# \- Stock ADJUSTMENT

# \- Stock movement records

# 

# Admin and Warehouse users can manage products and stock.

# 

# The API prevents stock from becoming negative.

# 

# \---

# 

# \## Sales Challans

# 

# The challan module supports:

# 

# \- Automatic challan number generation

# \- Customer selection

# \- Multiple products per challan

# \- Quantity per product

# \- Draft challans

# \- Confirmed challans

# \- Automatic stock deduction when confirmed

# \- Insufficient-stock validation

# \- Product snapshot data

# \- Created-by user tracking

# \- Creation timestamp

# \- Confirmation timestamp

# 

# When a challan is confirmed, the system checks stock availability before deducting inventory.

# 

# If stock is insufficient, the API returns an appropriate error and stock is not reduced.

# 

# \---

# 

# \# Technology Stack

# 

# \## Frontend

# 

# \- React

# \- Vite

# \- Axios

# \- JavaScript

# \- CSS

# 

# \## Backend

# 

# \- Node.js

# \- Express.js

# \- TypeScript

# \- JWT

# \- bcrypt

# \- Prisma ORM

# 

# \## Database

# 

# \- PostgreSQL

# \- Neon PostgreSQL

# 

# \---

# 

# \# Architecture

# 

# ```text

# React + Vite Frontend

# &#x20;       |

# &#x20;       | REST API

# &#x20;       v

# Express + Node.js Backend

# &#x20;       |

# &#x20;       +---- JWT Authentication

# &#x20;       |

# &#x20;       +---- Role Based Authorization

# &#x20;       |

# &#x20;       +---- Business Logic

# &#x20;       |

# &#x20;       v

# &#x20;    Prisma ORM

# &#x20;       |

# &#x20;       v

# &#x20;PostgreSQL / Neon

