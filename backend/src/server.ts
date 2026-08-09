import express from "express";
import cors from "cors";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import dotenv from "dotenv";
import {
  PrismaClient,
  Role,
  ChallanStatus,
  StockMovementType,
  CustomerType,
  CustomerStatus,
} from "../generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

dotenv.config();

const app = express();
const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL!,
});

const prisma = new PrismaClient({
  adapter,
});

const PORT = Number(process.env.PORT || 5000);
const JWT_SECRET =
  process.env.JWT_SECRET || "fundsroom-demo-secret-change-me";
const CORS_ORIGIN = process.env.CORS_ORIGIN || "http://localhost:5173";

const allowedOrigins = CORS_ORIGIN.split(",")
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes("*") || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(null, false);
    },
    credentials: true,
  })
);
app.use(express.json());

type AuthRequest = express.Request & {
  user?: {
    id: string;
    role: Role;
    email: string;
    name?: string;
  };
};

function auth(
  req: AuthRequest,
  res: express.Response,
  next: express.NextFunction
) {
  const header = req.headers.authorization;

  if (!header?.startsWith("Bearer ")) {
    return res.status(401).json({
      error: "Authentication required",
    });
  }

  const token = header.substring(7);

  try {
    const decoded = jwt.verify(token, JWT_SECRET);

    if (
      typeof decoded !== "object" ||
      !decoded ||
      !("id" in decoded) ||
      !("role" in decoded) ||
      !("email" in decoded)
    ) {
      return res.status(401).json({
        error: "Invalid token",
      });
    }

    req.user = {
      id: String(decoded.id),
      role: decoded.role as Role,
      email: String(decoded.email),
      name: "name" in decoded ? String(decoded.name) : undefined,
    };

    next();
  } catch {
    return res.status(401).json({
      error: "Invalid or expired token",
    });
  }
}

function roles(...allowed: Role[]) {
  return (
    req: AuthRequest,
    res: express.Response,
    next: express.NextFunction
  ) => {
    if (!req.user || !allowed.includes(req.user.role)) {
      return res.status(403).json({
        error: "Insufficient permissions",
      });
    }

    next();
  };
}

function paramId(value: string | string[]): string {
  return Array.isArray(value) ? value[0] : value;
}

function parsePage(query: express.Request["query"]) {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));
  return { page, limit, skip: (page - 1) * limit };
}

/* =========================
   HEALTH
========================= */

app.get("/api/health", (_req, res) => {
  res.json({
    status: "ok",
    service: "FundsRoom ERP API",
  });
});

/* =========================
   AUTH
========================= */

app.post("/api/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        error: "Email and password are required",
      });
    }

    const user = await prisma.user.findUnique({
      where: { email: String(email).toLowerCase().trim() },
    });

    if (!user) {
      return res.status(401).json({
        error: "Invalid email or password",
      });
    }

    const validPassword = await bcrypt.compare(password, user.passwordHash);

    if (!validPassword) {
      return res.status(401).json({
        error: "Invalid email or password",
      });
    }

    const token = jwt.sign(
      {
        id: user.id,
        email: user.email,
        role: user.role,
        name: user.name,
      },
      JWT_SECRET,
      {
        expiresIn: "8h",
      }
    );

    res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      error: "Login failed",
    });
  }
});

app.get("/api/auth/me", auth, async (req: AuthRequest, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.id },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
      },
    });

    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    res.json(user);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Could not fetch profile" });
  }
});

/* =========================
   DASHBOARD
========================= */

app.get(
  "/api/dashboard",
  auth,
  roles(Role.ADMIN, Role.SALES, Role.WAREHOUSE, Role.ACCOUNTS),
  async (_req, res) => {
    try {
      const [customers, products, challans, leads] = await Promise.all([
        prisma.customer.count(),
        prisma.product.findMany(),
        prisma.challan.groupBy({
          by: ["status"],
          _count: { _all: true },
        }),
        prisma.customer.count({ where: { status: CustomerStatus.LEAD } }),
      ]);

      const lowStock = products.filter((p) => p.stock <= p.minimumStock).length;
      const draftChallans =
        challans.find((c) => c.status === ChallanStatus.DRAFT)?._count._all || 0;
      const confirmedChallans =
        challans.find((c) => c.status === ChallanStatus.CONFIRMED)?._count._all ||
        0;

      res.json({
        customers,
        products: products.length,
        lowStock,
        leads,
        draftChallans,
        confirmedChallans,
      });
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Could not load dashboard" });
    }
  }
);

/* =========================
   CUSTOMERS
========================= */

app.get(
  "/api/customers",
  auth,
  roles(Role.ADMIN, Role.SALES, Role.ACCOUNTS),
  async (req, res) => {
    try {
      const search = String(req.query.search || "");
      const status = req.query.status as CustomerStatus | undefined;
      const type = req.query.type as CustomerType | undefined;
      const { page, limit, skip } = parsePage(req.query);

      const where = {
        ...(search
          ? {
              OR: [
                { name: { contains: search, mode: "insensitive" as const } },
                {
                  businessName: {
                    contains: search,
                    mode: "insensitive" as const,
                  },
                },
                { email: { contains: search, mode: "insensitive" as const } },
                { mobile: { contains: search, mode: "insensitive" as const } },
                {
                  gstNumber: { contains: search, mode: "insensitive" as const },
                },
              ],
            }
          : {}),
        ...(status && Object.values(CustomerStatus).includes(status)
          ? { status }
          : {}),
        ...(type && Object.values(CustomerType).includes(type) ? { type } : {}),
      };

      const [total, customers] = await Promise.all([
        prisma.customer.count({ where }),
        prisma.customer.findMany({
          where,
          orderBy: { updatedAt: "desc" },
          skip,
          take: limit,
        }),
      ]);

      res.json({
        data: customers,
        meta: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit) || 1,
        },
      });
    } catch (error) {
      console.error(error);
      res.status(500).json({
        error: "Could not fetch customers",
      });
    }
  }
);

app.get(
  "/api/customers/:id",
  auth,
  roles(Role.ADMIN, Role.SALES, Role.ACCOUNTS),
  async (req, res) => {
    try {
      const customer = await prisma.customer.findUnique({
        where: {
          id: paramId(req.params.id),
        },
        include: {
          followUps: {
            orderBy: { createdAt: "desc" },
            include: {
              createdBy: {
                select: { id: true, name: true, email: true },
              },
            },
          },
          challans: {
            include: {
              items: true,
              createdBy: {
                select: { id: true, name: true, email: true },
              },
            },
            orderBy: {
              createdAt: "desc",
            },
            take: 20,
          },
        },
      });

      if (!customer) {
        return res.status(404).json({
          error: "Customer not found",
        });
      }

      res.json(customer);
    } catch (error) {
      console.error(error);
      res.status(500).json({
        error: "Could not fetch customer",
      });
    }
  }
);

app.post(
  "/api/customers",
  auth,
  roles(Role.ADMIN, Role.SALES),
  async (req, res) => {
    try {
      const {
        name,
        businessName,
        email,
        mobile,
        phone,
        address,
        gstNumber,
        type = CustomerType.RETAIL,
        status = CustomerStatus.LEAD,
        followUpDate,
        notes,
      } = req.body;

      const mobileValue = mobile || phone;

      if (!name?.trim()) {
        return res.status(400).json({
          error: "Customer name is required",
        });
      }

      if (!businessName?.trim()) {
        return res.status(400).json({
          error: "Business name is required",
        });
      }

      if (!Object.values(CustomerType).includes(type)) {
        return res.status(400).json({
          error: "Invalid customer type. Use RETAIL, WHOLESALE, or DISTRIBUTOR",
        });
      }

      if (!Object.values(CustomerStatus).includes(status)) {
        return res.status(400).json({
          error: "Invalid customer status. Use LEAD, ACTIVE, or INACTIVE",
        });
      }

      const customer = await prisma.customer.create({
        data: {
          name: name.trim(),
          businessName: businessName.trim(),
          email: email || null,
          mobile: mobileValue || null,
          address: address || null,
          gstNumber: gstNumber || null,
          type,
          status,
          followUpDate: followUpDate ? new Date(followUpDate) : null,
          notes: notes || null,
        },
      });

      res.status(201).json(customer);
    } catch (error) {
      console.error(error);
      res.status(500).json({
        error: "Could not create customer",
      });
    }
  }
);

app.put(
  "/api/customers/:id",
  auth,
  roles(Role.ADMIN, Role.SALES),
  async (req, res) => {
    try {
      const {
        name,
        businessName,
        email,
        mobile,
        phone,
        address,
        gstNumber,
        type,
        status,
        followUpDate,
        notes,
      } = req.body;

      if (type !== undefined && !Object.values(CustomerType).includes(type)) {
        return res.status(400).json({ error: "Invalid customer type" });
      }

      if (
        status !== undefined &&
        !Object.values(CustomerStatus).includes(status)
      ) {
        return res.status(400).json({ error: "Invalid customer status" });
      }

      const customer = await prisma.customer.update({
        where: {
          id: paramId(req.params.id),
        },
        data: {
          ...(name !== undefined && { name: String(name).trim() }),
          ...(businessName !== undefined && {
            businessName: String(businessName).trim(),
          }),
          ...(email !== undefined && { email }),
          ...((mobile !== undefined || phone !== undefined) && {
            mobile: mobile ?? phone,
          }),
          ...(address !== undefined && { address }),
          ...(gstNumber !== undefined && { gstNumber }),
          ...(type !== undefined && { type }),
          ...(status !== undefined && { status }),
          ...(followUpDate !== undefined && {
            followUpDate: followUpDate ? new Date(followUpDate) : null,
          }),
          ...(notes !== undefined && { notes }),
        },
      });

      res.json(customer);
    } catch (error) {
      console.error(error);
      res.status(404).json({
        error: "Customer not found",
      });
    }
  }
);

app.post(
  "/api/customers/:id/follow-ups",
  auth,
  roles(Role.ADMIN, Role.SALES),
  async (req: AuthRequest, res) => {
    try {
      const note = String(req.body.note || "").trim();
      const followUpAt = req.body.followUpAt;

      if (!note) {
        return res.status(400).json({ error: "Follow-up note is required" });
      }

      const customerId = paramId(req.params.id);
      const customer = await prisma.customer.findUnique({
        where: { id: customerId },
      });

      if (!customer) {
        return res.status(404).json({ error: "Customer not found" });
      }

      const followUp = await prisma.$transaction(async (tx) => {
        const created = await tx.followUpNote.create({
          data: {
            customerId,
            note,
            followUpAt: followUpAt ? new Date(followUpAt) : null,
            createdById: req.user!.id,
          },
          include: {
            createdBy: {
              select: { id: true, name: true, email: true },
            },
          },
        });

        if (followUpAt) {
          await tx.customer.update({
            where: { id: customerId },
            data: { followUpDate: new Date(followUpAt) },
          });
        }

        return created;
      });

      res.status(201).json(followUp);
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Could not add follow-up" });
    }
  }
);

/* =========================
   PRODUCTS
========================= */

app.get(
  "/api/products",
  auth,
  roles(Role.ADMIN, Role.SALES, Role.WAREHOUSE, Role.ACCOUNTS),
  async (req, res) => {
    try {
      const search = String(req.query.search || "");
      const category = String(req.query.category || "");
      const lowStock = req.query.lowStock === "true";
      const { page, limit, skip } = parsePage(req.query);

      const where = {
        ...(search
          ? {
              OR: [
                { name: { contains: search, mode: "insensitive" as const } },
                { sku: { contains: search, mode: "insensitive" as const } },
                {
                  description: {
                    contains: search,
                    mode: "insensitive" as const,
                  },
                },
                {
                  category: { contains: search, mode: "insensitive" as const },
                },
              ],
            }
          : {}),
        ...(category
          ? {
              category: {
                equals: category,
                mode: "insensitive" as const,
              },
            }
          : {}),
      };

      let products = await prisma.product.findMany({
        where,
        orderBy: { updatedAt: "desc" },
      });

      if (lowStock) {
        products = products.filter((p) => p.stock <= p.minimumStock);
      }

      const total = products.length;
      const data = products.slice(skip, skip + limit);

      res.json({
        data,
        meta: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit) || 1,
        },
      });
    } catch (error) {
      console.error(error);
      res.status(500).json({
        error: "Could not fetch products",
      });
    }
  }
);

app.get(
  "/api/products/movements",
  auth,
  roles(Role.ADMIN, Role.WAREHOUSE, Role.ACCOUNTS),
  async (req, res) => {
    try {
      const productId = req.query.productId
        ? String(req.query.productId)
        : undefined;
      const { page, limit, skip } = parsePage(req.query);
      const where = productId ? { productId } : {};

      const [total, movements] = await Promise.all([
        prisma.stockMovement.count({ where }),
        prisma.stockMovement.findMany({
          where,
          orderBy: { createdAt: "desc" },
          skip,
          take: limit,
          include: {
            product: {
              select: { id: true, name: true, sku: true },
            },
            createdBy: {
              select: { id: true, name: true, email: true },
            },
          },
        }),
      ]);

      res.json({
        data: movements,
        meta: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit) || 1,
        },
      });
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Could not fetch stock movements" });
    }
  }
);

app.get(
  "/api/products/:id",
  auth,
  roles(Role.ADMIN, Role.SALES, Role.WAREHOUSE, Role.ACCOUNTS),
  async (req, res) => {
    try {
      const product = await prisma.product.findUnique({
        where: {
          id: paramId(req.params.id),
        },
        include: {
          stockMovements: {
            orderBy: {
              createdAt: "desc",
            },
            take: 50,
            include: {
              createdBy: {
                select: { id: true, name: true, email: true },
              },
            },
          },
        },
      });

      if (!product) {
        return res.status(404).json({
          error: "Product not found",
        });
      }

      res.json(product);
    } catch (error) {
      console.error(error);
      res.status(500).json({
        error: "Could not fetch product",
      });
    }
  }
);

app.post(
  "/api/products",
  auth,
  roles(Role.ADMIN, Role.WAREHOUSE),
  async (req: AuthRequest, res) => {
    try {
      const {
        sku,
        name,
        description,
        category,
        price,
        stock = 0,
        minimumStock = 0,
        warehouse,
        location,
      } = req.body;

      if (!sku || !name || price === undefined) {
        return res.status(400).json({
          error: "sku, name and price are required",
        });
      }

      const initialStock = Number(stock);
      const minStock = Number(minimumStock);

      if (!Number.isInteger(initialStock) || initialStock < 0) {
        return res.status(400).json({
          error: "Stock must be a non-negative integer",
        });
      }

      if (!Number.isInteger(minStock) || minStock < 0) {
        return res.status(400).json({
          error: "Minimum stock must be a non-negative integer",
        });
      }

      const product = await prisma.$transaction(async (tx) => {
        const created = await tx.product.create({
          data: {
            sku: String(sku).trim().toUpperCase(),
            name: String(name).trim(),
            description: description || null,
            category: category || null,
            price: Number(price),
            stock: initialStock,
            minimumStock: minStock,
            warehouse: warehouse || null,
            location: location || null,
          },
        });

        if (initialStock > 0) {
          await tx.stockMovement.create({
            data: {
              productId: created.id,
              createdById: req.user!.id,
              type: StockMovementType.IN,
              quantity: initialStock,
              reference: "Initial stock",
              reason: "Initial inventory on product create",
            },
          });
        }

        return created;
      });

      res.status(201).json(product);
    } catch (error) {
      console.error(error);
      res.status(400).json({
        error: "Could not create product. SKU may already exist.",
      });
    }
  }
);

app.put(
  "/api/products/:id",
  auth,
  roles(Role.ADMIN, Role.WAREHOUSE),
  async (req, res) => {
    try {
      const {
        sku,
        name,
        description,
        category,
        price,
        minimumStock,
        warehouse,
        location,
      } = req.body;

      const product = await prisma.product.update({
        where: {
          id: paramId(req.params.id),
        },
        data: {
          ...(sku !== undefined && { sku: String(sku).trim().toUpperCase() }),
          ...(name !== undefined && { name: String(name).trim() }),
          ...(description !== undefined && { description }),
          ...(category !== undefined && { category }),
          ...(price !== undefined && { price: Number(price) }),
          ...(minimumStock !== undefined && {
            minimumStock: Number(minimumStock),
          }),
          ...(warehouse !== undefined && { warehouse }),
          ...(location !== undefined && { location }),
        },
      });

      res.json(product);
    } catch (error) {
      console.error(error);
      res.status(404).json({
        error: "Product not found",
      });
    }
  }
);

/* =========================
   STOCK
========================= */

app.post(
  "/api/products/:id/stock",
  auth,
  roles(Role.ADMIN, Role.WAREHOUSE),
  async (req: AuthRequest, res) => {
    try {
      const quantity = Number(req.body.quantity);
      const type = req.body.type as StockMovementType;
      const reason = String(req.body.reason || req.body.reference || "").trim();

      if (
        !Number.isInteger(quantity) ||
        quantity <= 0 ||
        ![StockMovementType.IN, StockMovementType.OUT].includes(type)
      ) {
        return res.status(400).json({
          error: "Invalid stock movement. Use type IN or OUT with quantity > 0",
        });
      }

      if (!reason) {
        return res.status(400).json({
          error: "Reason is required for stock movement",
        });
      }

      const result = await prisma.$transaction(async (tx) => {
        const product = await tx.product.findUnique({
          where: {
            id: paramId(req.params.id),
          },
        });

        if (!product) {
          throw new Error("PRODUCT_NOT_FOUND");
        }

        const newStock =
          type === StockMovementType.IN
            ? product.stock + quantity
            : product.stock - quantity;

        if (newStock < 0) {
          throw new Error("INSUFFICIENT_STOCK");
        }

        const updated = await tx.product.update({
          where: {
            id: product.id,
          },
          data: {
            stock: newStock,
          },
        });

        const movement = await tx.stockMovement.create({
          data: {
            productId: product.id,
            createdById: req.user!.id,
            type,
            quantity,
            reference: req.body.reference || reason,
            reason,
          },
          include: {
            createdBy: {
              select: { id: true, name: true, email: true },
            },
            product: {
              select: { id: true, name: true, sku: true, stock: true },
            },
          },
        });

        return { product: updated, movement };
      });

      res.json(result);
    } catch (error: any) {
      if (error.message === "PRODUCT_NOT_FOUND") {
        return res.status(404).json({
          error: "Product not found",
        });
      }

      if (error.message === "INSUFFICIENT_STOCK") {
        return res.status(409).json({
          error: "Insufficient stock. Stock cannot go negative.",
        });
      }

      console.error(error);
      res.status(500).json({
        error: "Could not update stock",
      });
    }
  }
);

/* =========================
   CHALLANS
========================= */

app.get(
  "/api/challans",
  auth,
  roles(Role.ADMIN, Role.SALES, Role.WAREHOUSE, Role.ACCOUNTS),
  async (req, res) => {
    try {
      const search = String(req.query.search || "");
      const status = req.query.status as ChallanStatus | undefined;
      const { page, limit, skip } = parsePage(req.query);

      const where = {
        ...(status && Object.values(ChallanStatus).includes(status)
          ? { status }
          : {}),
        ...(search
          ? {
              OR: [
                {
                  challanNo: {
                    contains: search,
                    mode: "insensitive" as const,
                  },
                },
                {
                  customer: {
                    name: { contains: search, mode: "insensitive" as const },
                  },
                },
                {
                  customer: {
                    businessName: {
                      contains: search,
                      mode: "insensitive" as const,
                    },
                  },
                },
              ],
            }
          : {}),
      };

      const [total, challans] = await Promise.all([
        prisma.challan.count({ where }),
        prisma.challan.findMany({
          where,
          include: {
            customer: true,
            createdBy: {
              select: { id: true, name: true, email: true },
            },
            items: true,
          },
          orderBy: {
            createdAt: "desc",
          },
          skip,
          take: limit,
        }),
      ]);

      res.json({
        data: challans,
        meta: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit) || 1,
        },
      });
    } catch (error) {
      console.error(error);
      res.status(500).json({
        error: "Could not fetch challans",
      });
    }
  }
);

app.get(
  "/api/challans/:id",
  auth,
  roles(Role.ADMIN, Role.SALES, Role.WAREHOUSE, Role.ACCOUNTS),
  async (req, res) => {
    try {
      const challan = await prisma.challan.findUnique({
        where: { id: paramId(req.params.id) },
        include: {
          customer: true,
          createdBy: {
            select: { id: true, name: true, email: true },
          },
          items: true,
        },
      });

      if (!challan) {
        return res.status(404).json({ error: "Challan not found" });
      }

      res.json(challan);
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Could not fetch challan" });
    }
  }
);

app.post(
  "/api/challans",
  auth,
  roles(Role.ADMIN, Role.SALES),
  async (req: AuthRequest, res) => {
    try {
      const { customerId, items } = req.body;
      const status =
        req.body.status === ChallanStatus.CONFIRMED
          ? ChallanStatus.CONFIRMED
          : ChallanStatus.DRAFT;

      if (!customerId || !Array.isArray(items) || items.length === 0) {
        return res.status(400).json({
          error: "customerId and items are required",
        });
      }

      const customer = await prisma.customer.findUnique({
        where: {
          id: customerId,
        },
      });

      if (!customer) {
        return res.status(404).json({
          error: "Customer not found",
        });
      }

      const productIds = items.map((item: any) => item.productId);
      const products = await prisma.product.findMany({
        where: {
          id: {
            in: productIds,
          },
        },
      });

      const productMap = new Map(
        products.map((product) => [product.id, product])
      );

      for (const item of items) {
        const quantity = Number(item.quantity);

        if (
          !productMap.has(item.productId) ||
          !Number.isInteger(quantity) ||
          quantity <= 0
        ) {
          return res.status(400).json({
            error: "Invalid challan item",
          });
        }
      }

      if (status === ChallanStatus.CONFIRMED) {
        for (const item of items) {
          const product = productMap.get(item.productId)!;
          if (product.stock < Number(item.quantity)) {
            return res.status(409).json({
              error: `Insufficient stock for ${product.name} (${product.sku}). Available: ${product.stock}, requested: ${item.quantity}`,
            });
          }
        }
      }

      const totalQuantity = items.reduce(
        (sum: number, item: any) => sum + Number(item.quantity),
        0
      );

      const challan = await prisma.$transaction(async (tx) => {
        const count = await tx.challan.count();
        const challanNo = `CH-${String(count + 1).padStart(5, "0")}`;

        const created = await tx.challan.create({
          data: {
            challanNo,
            customerId,
            createdById: req.user!.id,
            status,
            totalQuantity,
            confirmedAt:
              status === ChallanStatus.CONFIRMED ? new Date() : null,
            items: {
              create: items.map((item: any) => {
                const product = productMap.get(item.productId)!;
                return {
                  productId: product.id,
                  quantity: Number(item.quantity),
                  unitPrice: product.price,
                  productName: product.name,
                  productSku: product.sku,
                };
              }),
            },
          },
          include: {
            customer: true,
            createdBy: {
              select: { id: true, name: true, email: true },
            },
            items: true,
          },
        });

        if (status === ChallanStatus.CONFIRMED) {
          for (const item of items) {
            const product = await tx.product.findUnique({
              where: { id: item.productId },
            });
            if (!product || product.stock < Number(item.quantity)) {
              throw new Error(`INSUFFICIENT_STOCK:${item.productId}`);
            }

            await tx.product.update({
              where: { id: product.id },
              data: { stock: { decrement: Number(item.quantity) } },
            });

            await tx.stockMovement.create({
              data: {
                productId: product.id,
                createdById: req.user!.id,
                type: StockMovementType.OUT,
                quantity: Number(item.quantity),
                reference: created.challanNo,
                reason: `Sales challan ${created.challanNo} confirmed`,
              },
            });
          }
        }

        return created;
      });

      res.status(201).json(challan);
    } catch (error: any) {
      if (String(error.message || "").startsWith("INSUFFICIENT_STOCK")) {
        return res.status(409).json({
          error: "Insufficient stock. Stock cannot go negative.",
        });
      }
      console.error(error);
      res.status(500).json({
        error: "Could not create challan",
      });
    }
  }
);

app.post(
  "/api/challans/:id/confirm",
  auth,
  roles(Role.ADMIN, Role.SALES),
  async (req: AuthRequest, res) => {
    try {
      const result = await prisma.$transaction(async (tx) => {
        const challan = await tx.challan.findUnique({
          where: {
            id: paramId(req.params.id),
          },
          include: {
            items: true,
          },
        });

        if (!challan) {
          throw new Error("NOT_FOUND");
        }

        if (challan.status === ChallanStatus.CONFIRMED) {
          throw new Error("ALREADY_CONFIRMED");
        }

        if (challan.status === ChallanStatus.CANCELLED) {
          throw new Error("CANCELLED");
        }

        for (const item of challan.items) {
          const product = await tx.product.findUnique({
            where: {
              id: item.productId,
            },
          });

          if (!product || product.stock < item.quantity) {
            throw new Error(`INSUFFICIENT_STOCK:${item.productSku}`);
          }
        }

        for (const item of challan.items) {
          await tx.product.update({
            where: {
              id: item.productId,
            },
            data: {
              stock: {
                decrement: item.quantity,
              },
            },
          });

          await tx.stockMovement.create({
            data: {
              productId: item.productId,
              createdById: req.user!.id,
              type: StockMovementType.OUT,
              quantity: item.quantity,
              reference: challan.challanNo,
              reason: `Sales challan ${challan.challanNo} confirmed`,
            },
          });
        }

        return tx.challan.update({
          where: {
            id: challan.id,
          },
          data: {
            status: ChallanStatus.CONFIRMED,
            confirmedAt: new Date(),
            totalQuantity: challan.items.reduce((s, i) => s + i.quantity, 0),
          },
          include: {
            customer: true,
            createdBy: {
              select: { id: true, name: true, email: true },
            },
            items: true,
          },
        });
      });

      res.json(result);
    } catch (error: any) {
      if (error.message === "NOT_FOUND") {
        return res.status(404).json({
          error: "Challan not found",
        });
      }

      if (error.message === "ALREADY_CONFIRMED") {
        return res.status(409).json({
          error: "Challan already confirmed",
        });
      }

      if (error.message === "CANCELLED") {
        return res.status(409).json({
          error: "Cancelled challan cannot be confirmed",
        });
      }

      if (error.message?.startsWith("INSUFFICIENT_STOCK")) {
        return res.status(409).json({
          error: `Insufficient stock for ${error.message.split(":")[1] || "product"}. Stock cannot go negative.`,
        });
      }

      console.error(error);
      res.status(500).json({
        error: "Could not confirm challan",
      });
    }
  }
);

app.post(
  "/api/challans/:id/cancel",
  auth,
  roles(Role.ADMIN, Role.SALES, Role.ACCOUNTS),
  async (req: AuthRequest, res) => {
    try {
      const result = await prisma.$transaction(async (tx) => {
        const challan = await tx.challan.findUnique({
          where: { id: paramId(req.params.id) },
          include: { items: true },
        });

        if (!challan) {
          throw new Error("NOT_FOUND");
        }

        if (challan.status === ChallanStatus.CANCELLED) {
          throw new Error("ALREADY_CANCELLED");
        }

        if (challan.status === ChallanStatus.CONFIRMED) {
          for (const item of challan.items) {
            await tx.product.update({
              where: { id: item.productId },
              data: { stock: { increment: item.quantity } },
            });
            await tx.stockMovement.create({
              data: {
                productId: item.productId,
                createdById: req.user!.id,
                type: StockMovementType.IN,
                quantity: item.quantity,
                reference: challan.challanNo,
                reason: `Sales challan ${challan.challanNo} cancelled - stock restored`,
              },
            });
          }
        }

        return tx.challan.update({
          where: { id: challan.id },
          data: {
            status: ChallanStatus.CANCELLED,
            cancelledAt: new Date(),
          },
          include: {
            customer: true,
            createdBy: {
              select: { id: true, name: true, email: true },
            },
            items: true,
          },
        });
      });

      res.json(result);
    } catch (error: any) {
      if (error.message === "NOT_FOUND") {
        return res.status(404).json({ error: "Challan not found" });
      }
      if (error.message === "ALREADY_CANCELLED") {
        return res.status(409).json({ error: "Challan already cancelled" });
      }
      console.error(error);
      res.status(500).json({ error: "Could not cancel challan" });
    }
  }
);

/* =========================
   ERROR HANDLER
========================= */

app.use(
  (
    error: any,
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction
  ) => {
    console.error(error);
    res.status(500).json({
      error: "Internal server error",
    });
  }
);

/* =========================
   START SERVER
========================= */

app.listen(PORT, () => {
  console.log(`FundsRoom API running on http://localhost:${PORT}`);
});
