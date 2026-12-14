import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";

import { can, type Permission } from "./permissions";
import { readSession } from "./session";

/**
 * Data Access Layer entry points. Every admin page and every admin server
 * action MUST go through one of these; the proxy only does an optimistic
 * cookie check and is not a security boundary.
 */
export const getSession = cache(readSession);

export type SessionUser = NonNullable<
  Awaited<ReturnType<typeof getSession>>
>["user"];

export async function requireUser(
  options: { allowPasswordChange?: boolean } = {}
): Promise<SessionUser> {
  const session = await getSession();
  if (!session) redirect("/admin/login");
  // Accounts created with a temporary password must set their own first.
  if (session.user.mustChangePassword && !options.allowPasswordChange) {
    redirect("/admin/account");
  }
  return session.user;
}

/** For pages: redirects when the role lacks the permission. */
export async function requirePermission(
  permission: Permission
): Promise<SessionUser> {
  const user = await requireUser();
  if (!can(user.role, permission)) redirect("/admin?denied=1");
  return user;
}

export class AuthError extends Error {
  constructor(readonly code: "unauthenticated" | "forbidden") {
    super(code);
  }
}

/** For server actions: throws instead of redirecting. */
export async function assertPermission(
  permission: Permission
): Promise<SessionUser> {
  const session = await getSession();
  if (!session) throw new AuthError("unauthenticated");
  if (session.user.mustChangePassword) throw new AuthError("forbidden");
  if (!can(session.user.role, permission)) throw new AuthError("forbidden");
  return session.user;
}
