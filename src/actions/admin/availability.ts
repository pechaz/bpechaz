"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";

import { db, runBatch } from "@/db";
import { availabilityBlocks, availabilityRules } from "@/db/schema";
import {
  bookingSettingsSchema,
  getBookingSettings,
  saveBookingSettings,
} from "@/lib/booking/settings";
import { hhmmToMinutes, parseLocalInput } from "@/lib/time";

import { guarded, zodFieldErrors } from "../guard";
import { fail, succeed } from "../types";

const hoursSchema = z.array(
  z.object({
    weekday: z.number().int().min(0).max(6),
    start: z.string(),
    end: z.string(),
  })
);

export async function saveWeeklyHours(
  input: { weekday: number; start: string; end: string }[]
) {
  return guarded("availability:manage", async () => {
    const parsed = hoursSchema.safeParse(input);
    if (!parsed.success || parsed.data.length > 70) return fail("invalid");

    const rows: { weekday: number; startMinute: number; endMinute: number }[] = [];
    for (const r of parsed.data) {
      const startMinute = hhmmToMinutes(r.start);
      const endMinute = hhmmToMinutes(r.end);
      if (startMinute === null || endMinute === null || startMinute >= endMinute) {
        return fail("invalid_range");
      }
      rows.push({ weekday: r.weekday, startMinute, endMinute });
    }

    // Ranges within one weekday must not overlap.
    for (let day = 0; day < 7; day++) {
      const ranges = rows
        .filter((r) => r.weekday === day)
        .sort((a, b) => a.startMinute - b.startMinute);
      for (let i = 1; i < ranges.length; i++) {
        if (ranges[i].startMinute < ranges[i - 1].endMinute) return fail("overlap");
      }
    }

    await runBatch(
      rows.length
        ? [db.delete(availabilityRules), db.insert(availabilityRules).values(rows)]
        : [db.delete(availabilityRules)]
    );
    revalidatePath("/admin/availability");
    return succeed(undefined, "saved");
  });
}

export async function saveBookingSettingsAction(input: unknown) {
  return guarded("availability:manage", async () => {
    const parsed = bookingSettingsSchema.safeParse(input);
    if (!parsed.success) return fail("invalid", zodFieldErrors(parsed.error));
    if (!parsed.data.durations.includes(parsed.data.defaultDuration)) {
      return fail("invalid", { defaultDuration: "default_duration" });
    }
    await saveBookingSettings({
      ...parsed.data,
      durations: [...new Set(parsed.data.durations)].sort((a, b) => a - b),
    });
    revalidatePath("/admin/availability");
    revalidatePath("/", "layout");
    return succeed(undefined, "saved");
  });
}

const blockSchema = z.object({
  start: z.string(),
  end: z.string(),
  reason: z.string().trim().max(120).optional(),
});

export async function addAvailabilityBlock(input: {
  start: string;
  end: string;
  reason?: string;
}) {
  return guarded("availability:manage", async (user) => {
    const parsed = blockSchema.safeParse(input);
    if (!parsed.success) return fail("invalid");
    const { timezone } = await getBookingSettings();
    const startsAt = parseLocalInput(parsed.data.start, timezone);
    const endsAt = parseLocalInput(parsed.data.end, timezone);
    if (!startsAt || !endsAt || endsAt <= startsAt) return fail("invalid_range");

    await db.insert(availabilityBlocks).values({
      startsAt,
      endsAt,
      reason: parsed.data.reason || null,
      createdBy: user.id,
    });
    revalidatePath("/admin/availability");
    return succeed(undefined, "added");
  });
}

export async function deleteAvailabilityBlock(id: string) {
  return guarded("availability:manage", async () => {
    const parsed = z.uuid().safeParse(id);
    if (!parsed.success) return fail("invalid");
    await db.delete(availabilityBlocks).where(eq(availabilityBlocks.id, parsed.data));
    revalidatePath("/admin/availability");
    return succeed();
  });
}
