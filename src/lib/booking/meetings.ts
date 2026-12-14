import "server-only";
import { and, eq, inArray } from "drizzle-orm";

import { db } from "@/db";
import { meetings, type Meeting } from "@/db/schema";
import {
  createMeetEvent,
  deleteCalendarEvent,
  fetchMeetLink,
  getGoogleConnection,
  isGoogleConfigured,
} from "@/lib/google/calendar";

import { getBookingSettings } from "./settings";

export const ACTIVE_STATUSES = ["pending", "confirmed"] as const;

/**
 * True when Postgres rejected a write because the slot is already taken:
 * exclusion violation (23P01), or the loser of a concurrent insert race being
 * aborted as a deadlock (40P01) / serialization failure (40001).
 */
export function isOverlapError(error: unknown): boolean {
  let current: unknown = error;
  for (let i = 0; i < 4 && current; i++) {
    const code = (current as { code?: string }).code;
    if (code === "23P01" || code === "40P01" || code === "40001") return true;
    current = (current as { cause?: unknown }).cause;
  }
  return false;
}

export async function isCalendarConnected(): Promise<boolean> {
  return isGoogleConfigured() && (await getGoogleConnection()) !== null;
}

/**
 * Ensures a confirmed meeting has a Google Calendar event with a Meet link.
 * Never throws: failures are recorded on the meeting for the admin to retry.
 */
export async function syncCalendarEvent(
  meetingId: string
): Promise<{ ok: boolean; error?: string }> {
  const [meeting] = await db
    .select()
    .from(meetings)
    .where(eq(meetings.id, meetingId))
    .limit(1);
  if (!meeting || meeting.status !== "confirmed") {
    return { ok: false, error: "not_confirmed" };
  }
  if (meeting.googleEventId && meeting.meetLink) return { ok: true };
  if (!(await isCalendarConnected())) {
    return { ok: false, error: "not_connected" };
  }

  try {
    if (meeting.googleEventId) {
      const meetLink = await fetchMeetLink(meeting.googleEventId);
      await db
        .update(meetings)
        .set({ meetLink, calendarError: meetLink ? null : "No Meet link returned" })
        .where(eq(meetings.id, meeting.id));
      return { ok: Boolean(meetLink) };
    }

    const settings = await getBookingSettings();
    const { eventId, meetLink } = await createMeetEvent(meeting, settings);
    await db
      .update(meetings)
      .set({
        googleEventId: eventId,
        meetLink,
        calendarError: meetLink ? null : "Event created but no Meet link returned",
      })
      .where(eq(meetings.id, meeting.id));
    return { ok: true };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("[meetings] calendar sync failed", message);
    await db
      .update(meetings)
      .set({ calendarError: message.slice(0, 500) })
      .where(eq(meetings.id, meeting.id));
    return { ok: false, error: message };
  }
}

/** Cancels an active meeting and removes its calendar event (guest gets notified by Google). */
export async function cancelMeetingRecord(
  meetingId: string,
  by: "guest" | "admin",
  reason?: string | null
): Promise<Meeting | null> {
  const [updated] = await db
    .update(meetings)
    .set({
      status: "cancelled",
      cancelledBy: by,
      cancelReason: reason?.trim() || null,
    })
    .where(
      and(eq(meetings.id, meetingId), inArray(meetings.status, ACTIVE_STATUSES))
    )
    .returning();
  if (!updated) return null;

  if (updated.googleEventId) {
    try {
      await deleteCalendarEvent(updated.googleEventId);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      console.error("[meetings] failed to delete calendar event", message);
      await db
        .update(meetings)
        .set({ calendarError: `Could not remove calendar event: ${message}`.slice(0, 500) })
        .where(eq(meetings.id, updated.id));
    }
  }
  return updated;
}
