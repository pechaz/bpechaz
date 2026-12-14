import "server-only";
import { and, eq, gt, inArray, lt } from "drizzle-orm";

import { db } from "@/db";
import { availabilityBlocks, availabilityRules, meetings } from "@/db/schema";
import { getBusyIntervals } from "@/lib/google/calendar";

import { generateSlots } from "./slots";
import { getBookingSettings, type BookingSettings } from "./settings";

const MIN = 60_000;
/** Longest range a single request may cover. */
export const MAX_RANGE_DAYS = 45;

export type SlotsResult = {
  settings: BookingSettings;
  slots: Date[];
};

export async function getAvailableSlots(
  from: Date,
  to: Date,
  durationMinutes: number,
  prefetched?: BookingSettings
): Promise<SlotsResult> {
  const settings = prefetched ?? (await getBookingSettings());
  if (!settings.enabled || !settings.durations.includes(durationMinutes)) {
    return { settings, slots: [] };
  }

  const pad = (settings.bufferMinutes + durationMinutes) * MIN;
  const lo = new Date(from.getTime() - pad);
  const hi = new Date(to.getTime() + pad);

  const [rules, blocks, existing, external] = await Promise.all([
    db.select().from(availabilityRules),
    db
      .select()
      .from(availabilityBlocks)
      .where(and(lt(availabilityBlocks.startsAt, hi), gt(availabilityBlocks.endsAt, lo))),
    db
      .select({ startsAt: meetings.startsAt, endsAt: meetings.endsAt })
      .from(meetings)
      .where(
        and(
          inArray(meetings.status, ["pending", "confirmed"]),
          lt(meetings.startsAt, hi),
          gt(meetings.endsAt, lo)
        )
      ),
    getBusyIntervals(lo, hi),
  ]);

  const slots = generateSlots({
    config: settings,
    rules,
    busy: [
      ...existing.map((m) => ({ start: m.startsAt, end: m.endsAt })),
      ...external,
    ],
    blocks: blocks.map((b) => ({ start: b.startsAt, end: b.endsAt })),
    from,
    to,
    durationMinutes,
    now: new Date(),
  });

  return { settings, slots };
}

/** True when `start` is still bookable for `durationMinutes`. */
export async function isSlotAvailable(
  start: Date,
  durationMinutes: number,
  settings: BookingSettings
): Promise<boolean> {
  const { slots } = await getAvailableSlots(
    new Date(start.getTime() - MIN),
    new Date(start.getTime() + MIN),
    durationMinutes,
    settings
  );
  return slots.some((s) => s.getTime() === start.getTime());
}

export async function getMeetingById(id: string) {
  const [row] = await db.select().from(meetings).where(eq(meetings.id, id)).limit(1);
  return row ?? null;
}
