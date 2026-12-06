import "dotenv/config";
import { defineConfig } from "prisma/config";

// Note: datasource.url is intentionally omitted here so that
// `prisma generate` succeeds at build time without DATABASE_URL.
// The runtime database connection is handled entirely by src/lib/prisma.ts
// using the pg Pool adapter with env vars injected at runtime.
// DATABASE_URL is only required for `prisma migrate` / `prisma db push`.
export default defineConfig({
    schema: "prisma/schema.prisma",
    migrations: {
        path: "prisma/migrations",
        seed: "npx tsx prisma/seed.ts",
    },
});
