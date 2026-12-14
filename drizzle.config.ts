import { defineConfig } from "drizzle-kit";

const P = "BP_PORTFOLIO_DB_";
const e = process.env;

// Migrations need a direct (non-pooled) connection. The Neon/Vercel
// integration for this project exposes its variables with a BP_PORTFOLIO_DB_
// prefix, so accept both prefixed and plain names.
const url =
  e.DATABASE_URL_UNPOOLED ||
  e[`${P}DATABASE_URL_UNPOOLED`] ||
  e.POSTGRES_URL_NON_POOLING ||
  e[`${P}POSTGRES_URL_NON_POOLING`] ||
  e.DATABASE_URL ||
  e[`${P}DATABASE_URL`] ||
  e.POSTGRES_URL ||
  e[`${P}POSTGRES_URL`];

export default defineConfig({
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: { url: url! },
});
