import type { MeetingStatus, MessageStatus } from "@/db/schema";
import type { Tone } from "@/components/admin/ui";

export function fmtDate(date: Date, tz: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: tz,
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function fmtShortDate(date: Date, tz: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: tz,
    day: "numeric",
    month: "short",
  }).format(date);
}

export function fmtTime(date: Date, tz: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: tz,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(date);
}

export function fmtDateTime(date: Date, tz: string): string {
  return `${fmtDate(date, tz)} · ${fmtTime(date, tz)}`;
}

export function tzAbbr(date: Date, tz: string): string {
  return (
    new Intl.DateTimeFormat("en-GB", { timeZone: tz, timeZoneName: "short" })
      .formatToParts(date)
      .find((p) => p.type === "timeZoneName")?.value ?? tz
  );
}

const RTF = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
export function relativeTime(date: Date, now = new Date()): string {
  const diff = (date.getTime() - now.getTime()) / 1000;
  const abs = Math.abs(diff);
  if (abs < 60) return "just now";
  if (abs < 3600) return RTF.format(Math.round(diff / 60), "minute");
  if (abs < 86400) return RTF.format(Math.round(diff / 3600), "hour");
  if (abs < 86400 * 30) return RTF.format(Math.round(diff / 86400), "day");
  if (abs < 86400 * 365) return RTF.format(Math.round(diff / 86400 / 30), "month");
  return RTF.format(Math.round(diff / 86400 / 365), "year");
}

export const MESSAGE_STATUS_META: Record<
  MessageStatus,
  { label: string; tone: Tone }
> = {
  new: { label: "New", tone: "primary" },
  read: { label: "Read", tone: "neutral" },
  replied: { label: "Replied", tone: "success" },
  archived: { label: "Archived", tone: "neutral" },
  spam: { label: "Spam", tone: "danger" },
};

export const MEETING_STATUS_META: Record<
  MeetingStatus,
  { label: string; tone: Tone }
> = {
  pending: { label: "Pending", tone: "warning" },
  confirmed: { label: "Confirmed", tone: "success" },
  completed: { label: "Completed", tone: "cyan" },
  cancelled: { label: "Cancelled", tone: "danger" },
  no_show: { label: "No-show", tone: "neutral" },
};

export const WEEKDAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
] as const;
