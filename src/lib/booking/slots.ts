import {
  addDaysYmd,
  weekdayOfYmd,
  ymdOf,
  zonedToUtc,
} from "@/lib/time";

/** Pure slot generation: no I/O, fully unit-testable. */

export type Interval = { start: Date; end: Date };

export type SlotRule = { weekday: number; startMinute: number; endMinute: number };

export type SlotConfig = {
  timezone: string;
  bufferMinutes: number;
  minNoticeHours: number;
  maxDaysAhead: number;
  slotStepMinutes: number;
};

export type SlotInput = {
  config: SlotConfig;
  rules: SlotRule[];
  /** Existing meetings and external calendar events: padded by the buffer. */
  busy: Interval[];
  /** Time-off blocks: respected exactly, no buffer. */
  blocks: Interval[];
  from: Date;
  to: Date;
  durationMinutes: number;
  now: Date;
};

const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

export function generateSlots(input: SlotInput): Date[] {
  const { config, rules, from, to, durationMinutes, now } = input;
  const earliest = now.getTime() + config.minNoticeHours * HOUR;
  const latest = now.getTime() + config.maxDaysAhead * DAY;
  const lo = Math.max(from.getTime(), earliest);
  const hi = Math.min(to.getTime(), latest);
  if (lo >= hi || rules.length === 0) return [];

  const buffer = config.bufferMinutes * MIN;
  const duration = durationMinutes * MIN;

  const busy = input.busy.map((b) => ({
    s: b.start.getTime() - buffer,
    e: b.end.getTime() + buffer,
  }));
  const blocks = input.blocks.map((b) => ({
    s: b.start.getTime(),
    e: b.end.getTime(),
  }));
  const blocked = [...busy, ...blocks];

  const byWeekday = new Map<number, SlotRule[]>();
  for (const rule of rules) {
    const list = byWeekday.get(rule.weekday) ?? [];
    list.push(rule);
    byWeekday.set(rule.weekday, list);
  }

  const out = new Set<number>();
  const last = ymdOf(new Date(hi), config.timezone);
  // Start one day early: a late-evening host-local slot can fall on the
  // requested range's first day in the guest's timezone.
  let day = addDaysYmd(ymdOf(new Date(lo), config.timezone), -1);
  const stop = addDaysYmd(last, 1);

  for (let guard = 0; guard < 400; guard++) {
    const dayRules = byWeekday.get(weekdayOfYmd(day));
    for (const rule of dayRules ?? []) {
      for (
        let minute = rule.startMinute;
        minute + durationMinutes <= rule.endMinute;
        minute += config.slotStepMinutes
      ) {
        const start = zonedToUtc(
          day.year,
          day.month,
          day.day,
          Math.floor(minute / 60),
          minute % 60,
          config.timezone
        ).getTime();
        const end = start + duration;
        if (start < lo || start >= hi) continue;
        if (blocked.some((b) => start < b.e && end > b.s)) continue;
        out.add(start);
      }
    }
    if (day.year === stop.year && day.month === stop.month && day.day === stop.day) break;
    day = addDaysYmd(day, 1);
  }

  return [...out].sort((a, b) => a - b).map((ms) => new Date(ms));
}
