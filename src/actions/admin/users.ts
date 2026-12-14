"use server";

import { and, eq, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";

import { db } from "@/db";
import { USER_ROLES, users } from "@/db/schema";
import { hashPassword, passwordIssue } from "@/lib/auth/password";
import { destroyUserSessions } from "@/lib/auth/session";

import { guarded, zodFieldErrors } from "../guard";
import { fail, succeed } from "../types";

const createSchema = z.object({
  name: z.string().trim().min(1, "name_required").max(100),
  email: z.email("email_invalid").max(254),
  role: z.enum(USER_ROLES),
  password: z.string().max(200),
});

async function otherActiveOwners(excludeId: string) {
  const rows = await db
    .select({ id: users.id })
    .from(users)
    .where(and(eq(users.role, "owner"), isNull(users.disabledAt)));
  return rows.filter((r) => r.id !== excludeId).length;
}

export async function createUser(input: z.input<typeof createSchema>) {
  return guarded("users:manage", async () => {
    const parsed = createSchema.safeParse(input);
    if (!parsed.success) return fail("invalid", zodFieldErrors(parsed.error));
    const issue = passwordIssue(parsed.data.password);
    if (issue) return fail(issue, { password: issue });

    const email = parsed.data.email.toLowerCase();
    const [existing] = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, email))
      .limit(1);
    if (existing) return fail("email_taken", { email: "email_taken" });

    await db.insert(users).values({
      email,
      name: parsed.data.name,
      role: parsed.data.role,
      passwordHash: await hashPassword(parsed.data.password),
      mustChangePassword: true,
    });
    revalidatePath("/admin/users");
    return succeed(undefined, "created");
  });
}

export async function updateUserRole(id: string, role: string) {
  return guarded("users:manage", async (actor) => {
    const parsedId = z.uuid().safeParse(id);
    const parsedRole = z.enum(USER_ROLES).safeParse(role);
    if (!parsedId.success || !parsedRole.success) return fail("invalid");
    if (parsedId.data === actor.id) return fail("cannot_modify_self");

    const [target] = await db.select().from(users).where(eq(users.id, parsedId.data)).limit(1);
    if (!target) return fail("not_found");
    if (
      target.role === "owner" &&
      parsedRole.data !== "owner" &&
      (await otherActiveOwners(target.id)) === 0
    ) {
      return fail("last_owner");
    }

    await db.update(users).set({ role: parsedRole.data }).where(eq(users.id, target.id));
    await destroyUserSessions(target.id); // permissions changed: force re-login
    revalidatePath("/admin/users");
    return succeed();
  });
}

export async function setUserDisabled(id: string, disabled: boolean) {
  return guarded("users:manage", async (actor) => {
    const parsedId = z.uuid().safeParse(id);
    if (!parsedId.success) return fail("invalid");
    if (parsedId.data === actor.id) return fail("cannot_modify_self");

    const [target] = await db.select().from(users).where(eq(users.id, parsedId.data)).limit(1);
    if (!target) return fail("not_found");
    if (disabled && target.role === "owner" && (await otherActiveOwners(target.id)) === 0) {
      return fail("last_owner");
    }

    await db
      .update(users)
      .set({ disabledAt: disabled ? new Date() : null })
      .where(eq(users.id, target.id));
    if (disabled) await destroyUserSessions(target.id);
    revalidatePath("/admin/users");
    return succeed();
  });
}

export async function resetUserPassword(id: string, password: string) {
  return guarded("users:manage", async (actor) => {
    const parsedId = z.uuid().safeParse(id);
    if (!parsedId.success) return fail("invalid");
    if (parsedId.data === actor.id) return fail("cannot_modify_self");
    const issue = passwordIssue(password);
    if (issue) return fail(issue);

    await db
      .update(users)
      .set({ passwordHash: await hashPassword(password), mustChangePassword: true })
      .where(eq(users.id, parsedId.data));
    await destroyUserSessions(parsedId.data);
    revalidatePath("/admin/users");
    return succeed(undefined, "password_reset");
  });
}
