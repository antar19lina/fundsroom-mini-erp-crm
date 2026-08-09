import dotenv from "dotenv";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import {
  PrismaClient,
  Role,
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

  console.log("\nAll demo users are ready.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
