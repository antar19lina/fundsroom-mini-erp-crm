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

async function main() {
  const passwordHash = await bcrypt.hash("Admin@123", 10);

  const user = await prisma.user.upsert({
    where: {
      email: "admin@fundsroom.com",
    },
    update: {
      passwordHash,
      role: Role.ADMIN,
      name: "FundsRoom Admin",
    },
    create: {
      name: "FundsRoom Admin",
      email: "admin@fundsroom.com",
      passwordHash,
      role: Role.ADMIN,
    },
  });

  console.log("Demo user created:");
  console.log(`Email: ${user.email}`);
  console.log("Password: Admin@123");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
