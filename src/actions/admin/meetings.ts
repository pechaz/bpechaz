"use server";

import { and, eq, inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";

import { db } from "@/db";
import { meetings } from "@/db/schema";
import {
  cancelMeetingRecord,
  isOverlapError,
  syncCalendarEvent,
} from "@/lib/booking/meetings";

import { guarded } from "../guard";
import { fail, succeed } from "../types";

const idSchema = z.uuid();

function refresh(id: string) {
  revalidatePath("/admin", "layout");
  revalidatePath(`/admin/meetings/${id}`);
}

export async function confirmMeeting(id: string) {
  return guarded("meetings:write", async () => {
    const parsed = idSchema.safeParse(id);
    if (!parsed.success) return fail("invalid");

    try {
      const [updated] = await db
        .update(meetings)
        .set({ status: "confirmed" })
        .where(and(eq(meetings.id, parsed.data), eq(meetings.status, "pending")))
        .returning({ id: meetings.id });
      if (!updated) return fail("invalid_state");
    } catch (error) {
      if (isOverlapError(error)) return fail("slot_unavailable");
      throw error;
    }

    const sync = await syncCalendarEvent(parsed.data);
    refresh(parsed.data);
    return succeed(undefined, sync.ok ? "confirmed_synced" : "confirmed");
  });
}

export async function cancelMeeting(id: string, reason?: string) {
  return guarded("meetings:write", async () => {
    const parsed = idSchema.safeParse(id);
    if (!parsed.success) return fail("invalid");
    const cancelled = await cancelMeetingRecord(
      parsed.data,
      "admin",
      reason?.slice(0, 300)
    );
    if (!cancelled) return fail("invalid_state");
    refresh(parsed.data);
    return succeed();
  });
}

export async function setMeetingOutcome(
  id: string,
  outcome: "completed" | "no_show"
) {
  return guarded("meetings:write", async () => {
    const parsedId = idSchema.safeParse(id);
    const parsedOutcome = z.enum(["completed", "no_show"]).safeParse(outcome);
    if (!parsedId.success || !parsedOutcome.success) return fail("invalid");

    const [updated] = await db
      .update(meetings)
      .set({ status: parsedOutcome.data })
      .where(
        and(
          eq(meetings.id, parsedId.data),
          inArray(meetings.status, ["confirmed", "pending"])
        )
      )
      .returning({ id: meetings.id });
    if (!updated) return fail("invalid_state");
    refresh(parsedId.data);
    return succeed();
  });
}

export async function retryCalendarSync(id: string) {
  return guarded("meetings:write", async () => {
    const parsed = idSchema.safeParse(id);
    if (!parsed.success) return fail("invalid");
    const result = await syncCalendarEvent(parsed.data);
    refresh(parsed.data);
    if (!result.ok) return fail(result.error === "not_connected" ? "not_connected" : "sync_failed");
    return succeed(undefined, "synced");
  });
}
