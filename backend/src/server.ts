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
const PORT = 5000;
const JWT_SECRET =
  process.env.JWT_SECRET || "fundsroom-demo-secret-change-me";

app.use(cors());
app.use(express.json());

type AuthRequest = express.Request & {
  user?: {
    id: string;
    role: Role;
    email: string;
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
      where: { email },
    });

    if (!user) {
      return res.status(401).json({
        error: "Invalid email or password",
      });
    }

    const validPassword = await bcrypt.compare(
      password,
      user.passwordHash
    );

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

/* =========================
   CUSTOMERS
========================= */

app.get("/api/customers", auth, async (req, res) => {
  try {
    const search = String(req.query.search || "");

    const customers = await prisma.customer.findMany({
      where: search
        ? {
            OR: [
              {
                name: {
                  contains: search,
                  mode: "insensitive",
                },
              },
              {
                email: {
                  contains: search,
                  mode: "insensitive",
                },
              },
              {
                phone: {
                  contains: search,
                  mode: "insensitive",
                },
              },
            ],
          }
        : undefined,
      orderBy: {
        createdAt: "desc",
      },
    });

    res.json(customers);
  } catch (error) {
    console.error(error);

    res.status(500).json({
      error: "Could not fetch customers",
    });
  }
});

app.post(
  "/api/customers",
  auth,
  roles(Role.ADMIN, Role.SALES),
  async (req, res) => {
    try {
      const { name, email, phone, address } = req.body;

      if (!name?.trim()) {
        return res.status(400).json({
          error: "Customer name is required",
        });
      }

      const customer = await prisma.customer.create({
        data: {
          name: name.trim(),
          email,
          phone,
          address,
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
      const customer = await prisma.customer.update({
        where: {
          id: req.params.id,
        },
        data: req.body,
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

/* =========================
   PRODUCTS
========================= */

app.get("/api/products", auth, async (req, res) => {
  try {
    const search = String(req.query.search || "");

    const products = await prisma.product.findMany({
      where: search
        ? {
            OR: [
              {
                name: {
                  contains: search,
                  mode: "insensitive",
                },
              },
              {
                sku: {
                  contains: search,
                  mode: "insensitive",
                },
              },
            ],
          }
        : undefined,
      orderBy: {
        createdAt: "desc",
      },
    });

    res.json(products);
  } catch (error) {
    console.error(error);

    res.status(500).json({
      error: "Could not fetch products",
    });
  }
});

app.post(
  "/api/products",
  auth,
  roles(Role.ADMIN, Role.WAREHOUSE),
  async (req, res) => {
    try {
      const {
        sku,
        name,
        description,
        price,
        stock = 0,
      } = req.body;

      if (!sku || !name || price === undefined) {
        return res.status(400).json({
          error: "sku, name and price are required",
        });
      }

      const initialStock = Number(stock);

      if (!Number.isInteger(initialStock) || initialStock < 0) {
        return res.status(400).json({
          error: "Stock must be a non-negative integer",
        });
      }

      const product = await prisma.product.create({
        data: {
          sku,
          name,
          description,
          price: Number(price),
          stock: initialStock,
        },
      });

      if (initialStock > 0) {
        await prisma.stockMovement.create({
          data: {
            productId: product.id,
            type: StockMovementType.IN,
            quantity: initialStock,
            reference: "Initial stock",
          },
        });
      }

      res.status(201).json(product);
    } catch (error) {
      console.error(error);

      res.status(400).json({
        error: "Could not create product. SKU may already exist.",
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
  async (req, res) => {
    try {
      const quantity = Number(req.body.quantity);
      const type = req.body.type as StockMovementType;

      if (
        !Number.isInteger(quantity) ||
        quantity <= 0 ||
        ![
          StockMovementType.IN,
          StockMovementType.OUT,
          StockMovementType.ADJUSTMENT,
        ].includes(type)
      ) {
        return res.status(400).json({
          error: "Invalid stock movement",
        });
      }

      const result = await prisma.$transaction(async (tx) => {
        const product = await tx.product.findUnique({
          where: {
            id: req.params.id,
          },
        });

        if (!product) {
          throw new Error("PRODUCT_NOT_FOUND");
        }

        let newStock = product.stock;

        if (type === StockMovementType.IN) {
          newStock = product.stock + quantity;
        } else if (type === StockMovementType.OUT) {
          newStock = product.stock - quantity;
        } else {
          newStock = quantity;
        }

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

        await tx.stockMovement.create({
          data: {
            productId: product.id,
            type,
            quantity,
            reference:
              req.body.reference || "Manual stock movement",
          },
        });

        return updated;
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
          error: "Insufficient stock",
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

app.get("/api/challans", auth, async (_req, res) => {
  try {
    const challans = await prisma.challan.findMany({
      include: {
        customer: true,
        items: true,
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    res.json(challans);
  } catch (error) {
    console.error(error);

    res.status(500).json({
      error: "Could not fetch challans",
    });
  }
});

app.post(
  "/api/challans",
  auth,
  roles(Role.ADMIN, Role.SALES),
  async (req: AuthRequest, res) => {
    try {
      const { customerId, items } = req.body;

      if (
        !customerId ||
        !Array.isArray(items) ||
        items.length === 0
      ) {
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

      const productIds = items.map(
        (item: any) => item.productId
      );

      const products = await prisma.product.findMany({
        where: {
          id: {
            in: productIds,
          },
        },
      });

      const productMap = new Map(
        products.map((product) => [
          product.id,
          product,
        ])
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

      const count = await prisma.challan.count();

      const challanNo = `CH-${String(count + 1).padStart(
        5,
        "0"
      )}`;

      const challan = await prisma.challan.create({
        data: {
          challanNo,
          customerId,
          createdById: req.user!.id,
          status: ChallanStatus.DRAFT,
          items: {
            create: items.map((item: any) => {
              const product = productMap.get(
                item.productId
              )!;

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
          items: true,
        },
      });

      res.status(201).json(challan);
    } catch (error) {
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
  async (req, res) => {
    try {
      const result = await prisma.$transaction(
        async (tx) => {
          const challan =
            await tx.challan.findUnique({
              where: {
                id: req.params.id,
              },
              include: {
                items: true,
              },
            });

          if (!challan) {
            throw new Error("NOT_FOUND");
          }

          if (
            challan.status === ChallanStatus.CONFIRMED
          ) {
            throw new Error("ALREADY_CONFIRMED");
          }

          for (const item of challan.items) {
            const product =
              await tx.product.findUnique({
                where: {
                  id: item.productId,
                },
              });

            if (
              !product ||
              product.stock < item.quantity
            ) {
              throw new Error(
                `INSUFFICIENT_STOCK:${item.productSku}`
              );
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
                type: StockMovementType.OUT,
                quantity: item.quantity,
                reference: challan.challanNo,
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
            },
            include: {
              customer: true,
              items: true,
            },
          });
        }
      );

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

      if (
        error.message?.startsWith(
          "INSUFFICIENT_STOCK"
        )
      ) {
        return res.status(409).json({
          error: error.message,
        });
      }

      console.error(error);

      res.status(500).json({
        error: "Could not confirm challan",
      });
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
  console.log(
    `FundsRoom API running on http://localhost:5000`
  );
});