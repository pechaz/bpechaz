import "server-only";
import { and, eq, gt, isNull, lt } from "drizzle-orm";
import { cookies } from "next/headers";

import { db } from "@/db";
import { sessions, users } from "@/db/schema";
import { randomToken, sha256Hex } from "@/lib/crypto";
import { getClientFingerprint } from "@/lib/request";

import { SESSION_COOKIE, SESSION_TTL_SECONDS } from "./constants";

/** Creates a DB-backed session and sets the cookie. Call from actions only. */
export async function createSession(userId: string) {
  const token = randomToken(32);
  const expiresAt = new Date(Date.now() + SESSION_TTL_SECONDS * 1000);
  const { ipHash, userAgent } = await getClientFingerprint();

  // Housekeeping: logins are rare, so pruning here keeps the table small
  // without needing a cron job.
  await db.delete(sessions).where(lt(sessions.expiresAt, new Date()));

  await db.insert(sessions).values({
    userId,
    tokenHash: sha256Hex(token),
    expiresAt,
    ipHash,
    userAgent,
  });

  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export async function destroyCurrentSession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) {
    await db.delete(sessions).where(eq(sessions.tokenHash, sha256Hex(token)));
  }
  jar.delete(SESSION_COOKIE);
}

/** Revokes every session of a user (password change, disable, role change). */
export async function destroyUserSessions(userId: string, exceptTokenHash?: string) {
  const rows = await db
    .select({ id: sessions.id, tokenHash: sessions.tokenHash })
    .from(sessions)
    .where(eq(sessions.userId, userId));
  for (const row of rows) {
    if (row.tokenHash !== exceptTokenHash) {
      await db.delete(sessions).where(eq(sessions.id, row.id));
    }
  }
}

export async function currentTokenHash(): Promise<string | null> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  return token ? sha256Hex(token) : null;
}

/** Resolves the session cookie to an active user, or null. */
export async function readSession() {
  const tokenHash = await currentTokenHash();
  if (!tokenHash) return null;

  const [row] = await db
    .select({
      sessionId: sessions.id,
      user: {
        id: users.id,
        email: users.email,
        name: users.name,
        role: users.role,
        mustChangePassword: users.mustChangePassword,
      },
    })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(
      and(
        eq(sessions.tokenHash, tokenHash),
        gt(sessions.expiresAt, new Date()),
        isNull(users.disabledAt)
      )
    )
    .limit(1);

  return row ? { sessionId: row.sessionId, tokenHash, user: row.user } : null;
}
