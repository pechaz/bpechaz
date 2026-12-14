"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";

import { db } from "@/db";
import { contactMessages, MESSAGE_STATUSES } from "@/db/schema";

import { guarded } from "../guard";
import { fail, succeed } from "../types";

const idSchema = z.uuid();

export async function setMessageStatus(id: string, status: string) {
  return guarded("messages:write", async () => {
    const parsedId = idSchema.safeParse(id);
    const parsedStatus = z.enum(MESSAGE_STATUSES).safeParse(status);
    if (!parsedId.success || !parsedStatus.success) return fail("invalid");

    await db
      .update(contactMessages)
      .set({ status: parsedStatus.data })
      .where(eq(contactMessages.id, parsedId.data));
    revalidatePath("/admin", "layout");
    return succeed();
  });
}

export async function saveMessageNote(id: string, note: string) {
  return guarded("messages:write", async () => {
    const parsedId = idSchema.safeParse(id);
    if (!parsedId.success || typeof note !== "string" || note.length > 4000) {
      return fail("invalid");
    }
    await db
      .update(contactMessages)
      .set({ note: note.trim() || null })
      .where(eq(contactMessages.id, parsedId.data));
    revalidatePath(`/admin/messages/${parsedId.data}`);
    return succeed(undefined, "saved");
  });
}

export async function deleteMessage(id: string) {
  return guarded("messages:delete", async () => {
    const parsedId = idSchema.safeParse(id);
    if (!parsedId.success) return fail("invalid");
    await db.delete(contactMessages).where(eq(contactMessages.id, parsedId.data));
    revalidatePath("/admin", "layout");
    return succeed();
  });
}
