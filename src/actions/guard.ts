import "server-only";
import { unstable_rethrow } from "next/navigation";
import type { z } from "zod";

import { AuthError, assertPermission, type SessionUser } from "@/lib/auth/dal";
import type { Permission } from "@/lib/auth/permissions";

import { fail, type ActionResult } from "./types";

/**
 * Wraps an admin server action: authenticates, authorises and normalises
 * errors. Server Actions are public HTTP endpoints, so the permission check
 * must live here and not only in the UI.
 */
export async function guarded<T = undefined>(
  permission: Permission,
  run: (user: SessionUser) => Promise<ActionResult<T>>
): Promise<ActionResult<T>> {
  try {
    const user = await assertPermission(permission);
    return await run(user);
  } catch (error) {
    unstable_rethrow(error);
    if (error instanceof AuthError) return fail(error.code);
    console.error("[action]", error);
    return fail("server_error");
  }
}

export function zodFieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    out[key] ??= issue.message;
  }
  return out;
}
