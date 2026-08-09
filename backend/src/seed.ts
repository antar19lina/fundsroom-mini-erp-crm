import dotenv from "dotenv";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import {
  PrismaClient,
  Role,
  CustomerType,
  CustomerStatus,
  StockMovementType,
} from "../generated/prisma/client";

dotenv.config();

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL!,
});

const prisma = new PrismaClient({ adapter });

const users = [
  {
    name: "FundsRoom Admin",
    email: "admin@fundsroom.com",
    password: "Admin@123",
    role: Role.ADMIN,
  },
  {
    name: "FundsRoom Sales",
    email: "sales@fundsroom.com",
    password: "Sales@123",
    role: Role.SALES,
  },
  {
    name: "FundsRoom Warehouse",
    email: "warehouse@fundsroom.com",
    password: "Warehouse@123",
    role: Role.WAREHOUSE,
  },
  {
    name: "FundsRoom Accounts",
    email: "accounts@fundsroom.com",
    password: "Accounts@123",
    role: Role.ACCOUNTS,
  },
];

async function main() {
  for (const data of users) {
    const passwordHash = await bcrypt.hash(data.password, 10);

    const user = await prisma.user.upsert({
      where: {
        email: data.email,
      },
      update: {
        name: data.name,
        passwordHash,
        role: data.role,
      },
      create: {
        name: data.name,
        email: data.email,
        passwordHash,
        role: data.role,
      },
    });

    console.log(`Created/updated: ${user.email} (${user.role})`);
  }

  const admin = await prisma.user.findUniqueOrThrow({
    where: { email: "admin@fundsroom.com" },
  });

  const customerDefs = [
    {
      name: "Ravi Sharma",
      mobile: "9876543210",
      email: "ravi@example.com",
      businessName: "Sharma Traders",
      gstNumber: "27AABCU9603R1ZM",
      type: CustomerType.WHOLESALE,
      address: "12 MG Road, Pune",
      status: CustomerStatus.ACTIVE,
      notes: "Prefers monthly bulk orders",
    },
    {
      name: "Anita Desai",
      mobile: "9123456780",
      email: "anita@example.com",
      businessName: "Desai Retail Mart",
      type: CustomerType.RETAIL,
      address: "45 FC Road, Mumbai",
      status: CustomerStatus.LEAD,
      notes: "Interested in kitchenware",
    },
  ];

  for (const c of customerDefs) {
    const existing = await prisma.customer.findFirst({
      where: { mobile: c.mobile },
    });
    if (!existing) {
      await prisma.customer.create({ data: c });
    }
  }

  const productDefs = [
    {
      sku: "SKU-BOTTLE-1L",
      name: "Steel Water Bottle 1L",
      category: "Kitchen",
      price: 249,
      stock: 120,
      minimumStock: 20,
      warehouse: "WH-A",
      location: "A1",
    },
    {
      sku: "SKU-TOTE-01",
      name: "Cotton Tote Bag",
      category: "Apparel",
      price: 149,
      stock: 80,
      minimumStock: 15,
      warehouse: "WH-B",
      location: "B2",
    },
  ];

  for (const p of productDefs) {
    const product = await prisma.product.upsert({
      where: { sku: p.sku },
      update: {
        name: p.name,
        category: p.category,
        price: p.price,
        minimumStock: p.minimumStock,
        warehouse: p.warehouse,
        location: p.location,
      },
      create: p,
    });

    const moves = await prisma.stockMovement.count({
      where: { productId: product.id },
    });
    if (moves === 0 && p.stock > 0) {
      await prisma.stockMovement.create({
        data: {
          productId: product.id,
          createdById: admin.id,
          type: StockMovementType.IN,
          quantity: p.stock,
          reason: "Initial stock seed",
          reference: "SEED",
        },
      });
    }
  }

  console.log("\nAll demo users and sample data are ready.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
