import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";

const globalForPrisma = globalThis as unknown as {
    prisma: PrismaClient | undefined;
};

// Ensure Node allows the Supabase pooler TLS certificate
process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0";

const pool = process.env.DB_HOST
  ? new Pool({
      host: process.env.DB_HOST,
      port: process.env.DB_PORT ? Number(process.env.DB_PORT) : 5432,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME || "postgres",
      ssl: { rejectUnauthorized: false },
    })
  : new Pool({
      connectionString: (process.env.DATABASE_URL || "").replace(/[?&]sslmode=[^&]+/, ""),
      ssl: { rejectUnauthorized: false },
    });

const adapter = new PrismaPg(pool);

export const prisma =
    globalForPrisma.prisma ?? new PrismaClient({ adapter });

if (process.env.NODE_ENV !== "production") {
    globalForPrisma.prisma = prisma;
}
