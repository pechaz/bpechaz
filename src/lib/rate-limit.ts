import "server-only";
import { eq, lt, sql } from "drizzle-orm";

import { db } from "@/db";
import { rateLimits } from "@/db/schema";

export type RateLimitResult = { ok: boolean; retryAfterSeconds: number };

/**
 * Fixed-window limiter backed by Postgres. One atomic upsert per check, so it
 * needs no extra infrastructure (no Redis) and is safe under concurrency.
 */
export async function rateLimit(
  key: string,
  limit: number,
  windowSeconds: number
): Promise<RateLimitResult> {
  const resetAt = new Date(Date.now() + windowSeconds * 1000);

  const [row] = await db
    .insert(rateLimits)
    .values({ key, count: 1, resetAt })
    .onConflictDoUpdate({
      target: rateLimits.key,
      set: {
        count: sql`case when ${rateLimits.resetAt} <= now() then 1 else ${rateLimits.count} + 1 end`,
        resetAt: sql`case when ${rateLimits.resetAt} <= now() then excluded.reset_at else ${rateLimits.resetAt} end`,
      },
    })
    .returning({ count: rateLimits.count, resetAt: rateLimits.resetAt });

  // Opportunistic cleanup keeps the table tiny without needing a cron job.
  if (Math.random() < 0.02) {
    await db
      .delete(rateLimits)
      .where(lt(rateLimits.resetAt, new Date(Date.now() - 3600_000)));
  }

  return {
    ok: row.count <= limit,
    retryAfterSeconds: Math.max(
      1,
      Math.ceil((row.resetAt.getTime() - Date.now()) / 1000)
    ),
  };
}

export async function resetRateLimit(key: string) {
  await db.delete(rateLimits).where(eq(rateLimits.key, key));
}
