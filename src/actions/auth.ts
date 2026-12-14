"use server";

import { and, eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { z } from "zod";

import { db } from "@/db";
import { users } from "@/db/schema";
import { getSession } from "@/lib/auth/dal";
import {
  dummyHash,
  hashPassword,
  passwordIssue,
  verifyPassword,
} from "@/lib/auth/password";
import {
  createSession,
  currentTokenHash,
  destroyCurrentSession,
  destroyUserSessions,
} from "@/lib/auth/session";
import { rateLimit, resetRateLimit } from "@/lib/rate-limit";
import { getClientFingerprint } from "@/lib/request";

import { fail, succeed, type ActionResult } from "./types";

export type LoginState = { error?: string } | undefined;

const loginSchema = z.object({
  email: z.email().max(254),
  password: z.string().min(1).max(200),
});

/** Only same-site /admin paths are valid post-login destinations. */
function safeNext(value: FormDataEntryValue | null): string {
  const next = typeof value === "string" ? value : "";
  return next.startsWith("/admin") && !next.startsWith("//") && !next.includes("\\")
    ? next
    : "/admin";
}

export async function loginAction(
  _prev: LoginState,
  formData: FormData
): Promise<LoginState> {
  const parsed = loginSchema.safeParse({
    email: String(formData.get("email") ?? "").trim().toLowerCase(),
    password: String(formData.get("password") ?? ""),
  });
  if (!parsed.success) return { error: "invalid_credentials" };
  const { email, password } = parsed.data;

  const { ipHash } = await getClientFingerprint();
  const ipLimit = await rateLimit(`login:ip:${ipHash}`, 20, 15 * 60);
  const emailKey = `login:email:${email}`;
  const emailLimit = await rateLimit(emailKey, 6, 15 * 60);
  if (!ipLimit.ok || !emailLimit.ok) return { error: "rate_limited" };

  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.email, email))
    .limit(1);

  // Always run a hash comparison so response time never reveals whether the
  // account exists.
  const valid = await verifyPassword(
    password,
    user?.passwordHash ?? (await dummyHash())
  );
  if (!user || !valid || user.disabledAt) return { error: "invalid_credentials" };

  await resetRateLimit(emailKey);
  await db.update(users).set({ lastLoginAt: new Date() }).where(eq(users.id, user.id));
  await createSession(user.id);

  redirect(user.mustChangePassword ? "/admin/account" : safeNext(formData.get("next")));
}

export async function logoutAction() {
  await destroyCurrentSession();
  redirect("/admin/login");
}

const passwordSchema = z.object({
  current: z.string().min(1).max(200),
  next: z.string().max(200),
});

export async function changePasswordAction(input: {
  current: string;
  next: string;
}): Promise<ActionResult> {
  const session = await getSession();
  if (!session) return fail("unauthenticated");

  const parsed = passwordSchema.safeParse(input);
  if (!parsed.success) return fail("invalid");

  const issue = passwordIssue(parsed.data.next);
  if (issue) return fail(issue, { next: issue });

  const { ipHash } = await getClientFingerprint();
  const limit = await rateLimit(`pwd:${session.user.id}:${ipHash}`, 8, 15 * 60);
  if (!limit.ok) return fail("rate_limited");

  const [user] = await db
    .select()
    .from(users)
    .where(and(eq(users.id, session.user.id)))
    .limit(1);
  if (!user || !(await verifyPassword(parsed.data.current, user.passwordHash))) {
    return fail("wrong_password", { current: "wrong_password" });
  }
  if (parsed.data.current === parsed.data.next) {
    return fail("password_same", { next: "password_same" });
  }

  await db
    .update(users)
    .set({
      passwordHash: await hashPassword(parsed.data.next),
      mustChangePassword: false,
    })
    .where(eq(users.id, user.id));

  // Sign out every other device, keep this one.
  await destroyUserSessions(user.id, (await currentTokenHash()) ?? undefined);
  return succeed(undefined, "password_changed");
}
