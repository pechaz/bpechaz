"use server";

import { and, eq, gt, inArray, sql } from "drizzle-orm";
import { z } from "zod";

import { db } from "@/db";
import { meetings } from "@/db/schema";
import { isSlotAvailable } from "@/lib/booking/availability";
import {
  cancelMeetingRecord,
  isOverlapError,
  syncCalendarEvent,
} from "@/lib/booking/meetings";
import { getBookingSettings } from "@/lib/booking/settings";
import { randomToken } from "@/lib/crypto";
import { rateLimit } from "@/lib/rate-limit";
import { getClientFingerprint } from "@/lib/request";
import { isValidTimeZone } from "@/lib/time";

import { zodFieldErrors } from "./guard";
import { fail, succeed, type ActionResult } from "./types";

const MAX_ACTIVE_PER_EMAIL = 2;

const schema = z.object({
  start: z.iso.datetime(),
  duration: z.number().int().positive(),
  name: z.string().trim().min(1, "name_required").max(100, "too_long"),
  email: z.email("email_invalid").max(254, "too_long"),
  topic: z.string().trim().max(200, "too_long").optional(),
  notes: z.string().trim().max(2000, "too_long").optional(),
  timezone: z.string().refine(isValidTimeZone, "invalid_timezone"),
  locale: z.enum(["en", "fa"]).catch("en"),
  website: z.string().max(200).optional(),
});

export type BookMeetingInput = z.input<typeof schema>;

export type BookingConfirmation = {
  token: string;
  startsAt: string;
  endsAt: string;
  status: "pending" | "confirmed";
  meetLink: string | null;
};

export async function bookMeeting(
  input: BookMeetingInput
): Promise<ActionResult<BookingConfirmation>> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) return fail("invalid", zodFieldErrors(parsed.error));
  const data = parsed.data;
  if (data.website) return fail("slot_unavailable"); // honeypot

  try {
    const { ipHash } = await getClientFingerprint();
    const limit = await rateLimit(`book:${ipHash}`, 6, 60 * 60);
    if (!limit.ok) return fail("rate_limited");

    const settings = await getBookingSettings();
    if (!settings.enabled) return fail("booking_disabled");
    if (!settings.durations.includes(data.duration)) return fail("invalid");

    const startsAt = new Date(data.start);
    const endsAt = new Date(startsAt.getTime() + data.duration * 60_000);
    const email = data.email.toLowerCase();

    if (!(await isSlotAvailable(startsAt, data.duration, settings))) {
      return fail("slot_unavailable");
    }

    // Stop one person from hoarding the calendar with many pending bookings.
    const [{ count }] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(meetings)
      .where(
        and(
          eq(meetings.email, email),
          inArray(meetings.status, ["pending", "confirmed"]),
          gt(meetings.startsAt, new Date())
        )
      );
    if (count >= MAX_ACTIVE_PER_EMAIL) return fail("too_many_bookings");

    const status = settings.autoConfirm ? "confirmed" : "pending";
    let meeting;
    try {
      [meeting] = await db
        .insert(meetings)
        .values({
          publicToken: randomToken(24),
          name: data.name,
          email,
          topic: data.topic || null,
          notes: data.notes || null,
          guestTimezone: data.timezone,
          locale: data.locale,
          startsAt,
          endsAt,
          durationMinutes: data.duration,
          status,
          ipHash,
        })
        .returning();
    } catch (error) {
      // Lost the race for this slot: the DB exclusion constraint decided.
      if (isOverlapError(error)) return fail("slot_unavailable");
      throw error;
    }

    let meetLink: string | null = null;
    if (status === "confirmed") {
      await syncCalendarEvent(meeting.id);
      const [fresh] = await db
        .select({ meetLink: meetings.meetLink })
        .from(meetings)
        .where(eq(meetings.id, meeting.id));
      meetLink = fresh?.meetLink ?? null;
    }

    return succeed({
      token: meeting.publicToken,
      startsAt: startsAt.toISOString(),
      endsAt: endsAt.toISOString(),
      status,
      meetLink,
    });
  } catch (error) {
    console.error("[booking] failed", error);
    return fail("server_error");
  }
}

export async function cancelMeetingByToken(
  token: string,
  reason?: string
): Promise<ActionResult> {
  try {
    if (typeof token !== "string" || token.length < 16 || token.length > 64) {
      return fail("not_found");
    }
    const { ipHash } = await getClientFingerprint();
    const limit = await rateLimit(`cancel:${ipHash}`, 20, 60 * 60);
    if (!limit.ok) return fail("rate_limited");

    const [meeting] = await db
      .select()
      .from(meetings)
      .where(eq(meetings.publicToken, token))
      .limit(1);
    if (!meeting) return fail("not_found");
    if (
      !["pending", "confirmed"].includes(meeting.status) ||
      meeting.startsAt <= new Date()
    ) {
      return fail("not_cancellable");
    }

    const cancelled = await cancelMeetingRecord(
      meeting.id,
      "guest",
      reason?.slice(0, 300)
    );
    return cancelled ? succeed() : fail("not_cancellable");
  } catch (error) {
    console.error("[booking] cancel failed", error);
    return fail("server_error");
  }
}
