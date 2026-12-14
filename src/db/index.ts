import { neon } from "@neondatabase/serverless";
import { drizzle as drizzleNeon, type NeonHttpDatabase } from "drizzle-orm/neon-http";
import { drizzle as drizzlePg } from "drizzle-orm/node-postgres";
import type { BatchItem } from "drizzle-orm/batch";
import { Pool } from "pg";

import * as schema from "./schema";

export type Db = NeonHttpDatabase<typeof schema>;

const LOCAL_HOST = /@(localhost|127\.0\.0\.1|\[::1\]|host\.docker\.internal)(:|\/|\?|$)/;

/**
 * The Neon/Vercel integration for this project was created with the prefix
 * `BP_PORTFOLIO_DB_`, so its variables arrive as e.g.
 * `BP_PORTFOLIO_DB_DATABASE_URL`. A plain `DATABASE_URL` (local dev) wins.
 */
const PREFIX = "BP_PORTFOLIO_DB_";
function resolveDatabaseUrl(): string | undefined {
  const e = process.env;
  return (
    e.DATABASE_URL ||
    e[`${PREFIX}DATABASE_URL`] ||
    e.POSTGRES_URL ||
    e[`${PREFIX}POSTGRES_URL`] ||
    undefined
  );
}

type Cache = { db?: Db; pool?: Pool; neon?: boolean };
const globalCache = globalThis as unknown as { __bpDb?: Cache };
const cache: Cache = (globalCache.__bpDb ??= {});

/**
 * Production talks to Neon over HTTP (one round-trip per query, no TCP/TLS
 * handshake on cold start). Local development against a plain Postgres
 * container uses `pg`, so no Neon account is needed to hack on the project.
 */
function createDb(): Db {
  const url = resolveDatabaseUrl();
  if (!url) {
    throw new Error(
      "No database URL found. Set DATABASE_URL (or the Neon integration's BP_PORTFOLIO_DB_DATABASE_URL)."
    );
  }

  if (LOCAL_HOST.test(url)) {
    cache.pool = new Pool({ connectionString: url, max: 5 });
    return drizzlePg(cache.pool, { schema }) as unknown as Db;
  }

  cache.neon = true;
  return drizzleNeon(neon(url), { schema });
}

export function getDb(): Db {
  return (cache.db ??= createDb());
}

/**
 * Lazily-connected handle, so importing this module never throws during
 * `next build` when DATABASE_URL is intentionally absent.
 */
export const db: Db = new Proxy({} as Db, {
  get(_target, prop) {
    const instance = getDb();
    const value = Reflect.get(instance, prop, instance);
    return typeof value === "function" ? value.bind(instance) : value;
  },
});

export { schema };

/**
 * Runs several statements atomically on Neon (single HTTP request, one
 * implicit transaction). Falls back to sequential execution for local `pg`.
 */
export async function runBatch(items: [BatchItem<"pg">, ...BatchItem<"pg">[]]) {
  const instance = getDb();
  if (cache.neon) {
    await instance.batch(items);
    return;
  }
  for (const item of items) await item;
}
