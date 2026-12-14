/**
 * Timezone maths on top of Intl only (no date library). "Wall time" means the
 * clock reading in a given IANA zone, e.g. 09:00 in Asia/Tehran.
 */

export function isValidTimeZone(tz: string): boolean {
  try {
    new Intl.DateTimeFormat("en", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

const formatterCache = new Map<string, Intl.DateTimeFormat>();
function partsFormatter(tz: string) {
  let f = formatterCache.get(tz);
  if (!f) {
    f = new Intl.DateTimeFormat("en-US", {
      timeZone: tz,
      hourCycle: "h23",
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
      second: "numeric",
      weekday: "short",
    });
    formatterCache.set(tz, f);
  }
  return f;
}

export type WallTime = {
  year: number;
  month: number; // 1-12
  day: number;
  hour: number;
  minute: number;
  second: number;
  /** 0 = Sunday … 6 = Saturday */
  weekday: number;
};

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** The clock reading of `date` in `tz`. */
export function wallTime(date: Date, tz: string): WallTime {
  const out: Record<string, string> = {};
  for (const p of partsFormatter(tz).formatToParts(date)) out[p.type] = p.value;
  return {
    year: Number(out.year),
    month: Number(out.month),
    day: Number(out.day),
    hour: Number(out.hour) % 24,
    minute: Number(out.minute),
    second: Number(out.second),
    weekday: WEEKDAYS.indexOf(out.weekday),
  };
}

/** Offset (ms) of `tz` from UTC at the instant `date`. */
export function tzOffsetMs(date: Date, tz: string): number {
  const w = wallTime(date, tz);
  const asUtc = Date.UTC(w.year, w.month - 1, w.day, w.hour, w.minute, w.second);
  return asUtc - Math.floor(date.getTime() / 1000) * 1000;
}

/**
 * Converts a wall-clock time in `tz` to the matching UTC instant. Handles DST
 * transitions: gaps resolve forward, overlaps pick the first occurrence.
 */
export function zonedToUtc(
  y: number,
  m: number,
  d: number,
  hour: number,
  minute: number,
  tz: string
): Date {
  const naive = Date.UTC(y, m - 1, d, hour, minute);
  let guess = naive - tzOffsetMs(new Date(naive), tz);
  const corrected = naive - tzOffsetMs(new Date(guess), tz);
  if (corrected !== guess) guess = corrected;
  return new Date(guess);
}

export type YMD = { year: number; month: number; day: number };

export function ymdOf(date: Date, tz: string): YMD {
  const w = wallTime(date, tz);
  return { year: w.year, month: w.month, day: w.day };
}

export function addDaysYmd(ymd: YMD, days: number): YMD {
  const d = new Date(Date.UTC(ymd.year, ymd.month - 1, ymd.day + days));
  return {
    year: d.getUTCFullYear(),
    month: d.getUTCMonth() + 1,
    day: d.getUTCDate(),
  };
}

export function weekdayOfYmd(ymd: YMD): number {
  return new Date(Date.UTC(ymd.year, ymd.month - 1, ymd.day)).getUTCDay();
}

export function ymdKey(ymd: YMD): string {
  return `${ymd.year}-${String(ymd.month).padStart(2, "0")}-${String(ymd.day).padStart(2, "0")}`;
}

export function parseYmdKey(key: string): YMD | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key);
  if (!m) return null;
  const ymd = { year: Number(m[1]), month: Number(m[2]), day: Number(m[3]) };
  const check = new Date(Date.UTC(ymd.year, ymd.month - 1, ymd.day));
  return check.getUTCDate() === ymd.day && check.getUTCMonth() === ymd.month - 1
    ? ymd
    : null;
}

export function minutesToHHMM(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function hhmmToMinutes(value: string): number | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec(value);
  if (!m) return null;
  const mins = Number(m[1]) * 60 + Number(m[2]);
  return Number(m[1]) <= 24 && Number(m[2]) < 60 && mins <= 1440 ? mins : null;
}

/** "2026-03-08T14:30" (datetime-local value) in `tz` → UTC Date. */
export function parseLocalInput(value: string, tz: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(value);
  if (!m) return null;
  const ymd = parseYmdKey(`${m[1]}-${m[2]}-${m[3]}`);
  if (!ymd) return null;
  return zonedToUtc(ymd.year, ymd.month, ymd.day, Number(m[4]), Number(m[5]), tz);
}

export function toLocalInput(date: Date, tz: string): string {
  const w = wallTime(date, tz);
  return `${ymdKey(w)}T${String(w.hour).padStart(2, "0")}:${String(w.minute).padStart(2, "0")}`;
}
