import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";

// ─── Singleton pattern for both development and production ───────────────────
// In development: use globalThis to survive HMR hot-reloads.
// In production (Vercel serverless): module-level singletons ARE preserved
// within the same function instance lifetime, so we always use the module-level
// singleton. The globalThis guard prevents duplicate instances in dev only.

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
  pgPool: Pool | undefined;
};

function createPool(): Pool {
  // Supabase has two pooler modes:
  //   Port 5432 → Session Pooler   (holds connection for session lifetime — BAD for serverless)
  //   Port 6543 → Transaction Pooler (returns connection after each tx — CORRECT for serverless)
  //
  // DB_PORT must be set to 6543 (transaction pooler) in the Vercel backend env vars.
  // This pool is shared across all requests in the same serverless function instance.
  return new Pool({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT ? Number(process.env.DB_PORT) : 6543,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME || "postgres",
    ssl: { rejectUnauthorized: false },
    // Conservative pool size for serverless:
    // Each Vercel function instance holds at most 2 connections.
    // With Supabase free tier limit of 15, this supports ~7 concurrent instances safely.
    max: 2,
    // Release idle connections quickly to avoid holding the pool
    idleTimeoutMillis: 10000,
    // Connection timeout — fail fast rather than queuing indefinitely
    connectionTimeoutMillis: 5000,
  });
}

// Reuse existing pool if available (same function instance), otherwise create once
const pool = globalForPrisma.pgPool ?? createPool();
const adapter = new PrismaPg(pool);

export const prisma = globalForPrisma.prisma ?? new PrismaClient({ adapter });

// Always store on globalThis — works in both dev (HMR) and production (instance reuse)
globalForPrisma.pgPool = pool;
globalForPrisma.prisma = prisma;
