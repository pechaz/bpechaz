import "server-only";
import {
  and,
  count,
  desc,
  eq,
  gte,
  ilike,
  inArray,
  lt,
  ne,
  or,
  sql,
  asc,
  type SQL,
} from "drizzle-orm";

import { db } from "@/db";
import {
  contactMessages,
  meetings,
  MESSAGE_STATUSES,
  type MessageStatus,
} from "@/db/schema";

export const PAGE_SIZE = 15;

export async function getNavCounts() {
  const [[messages], [pending]] = await Promise.all([
    db
      .select({ n: count() })
      .from(contactMessages)
      .where(eq(contactMessages.status, "new")),
    db
      .select({ n: count() })
      .from(meetings)
      .where(and(eq(meetings.status, "pending"), gte(meetings.startsAt, new Date()))),
  ]);
  return { newMessages: messages.n, pendingMeetings: pending.n };
}

/* ------------------------------ Messages -------------------------------- */

export type MessageFilter = "inbox" | MessageStatus | "all";

export function parseMessageFilter(value: string | undefined): MessageFilter {
  if (value === "all") return "all";
  if ((MESSAGE_STATUSES as readonly string[]).includes(value ?? "")) {
    return value as MessageStatus;
  }
  return "inbox";
}

function escapeLike(value: string) {
  return value.replace(/[\\%_]/g, (c) => `\\${c}`);
}

export async function listMessages(opts: {
  filter: MessageFilter;
  q?: string;
  page: number;
}) {
  const conditions: SQL[] = [];
  if (opts.filter === "inbox") {
    conditions.push(
      inArray(contactMessages.status, ["new", "read", "replied"])
    );
  } else if (opts.filter !== "all") {
    conditions.push(eq(contactMessages.status, opts.filter));
  }
  if (opts.q) {
    const term = `%${escapeLike(opts.q)}%`;
    conditions.push(
      or(
        ilike(contactMessages.name, term),
        ilike(contactMessages.email, term),
        ilike(contactMessages.subject, term),
        ilike(contactMessages.message, term)
      )!
    );
  }
  const where = conditions.length ? and(...conditions) : undefined;

  const [rows, [total]] = await Promise.all([
    db
      .select()
      .from(contactMessages)
      .where(where)
      .orderBy(desc(contactMessages.createdAt))
      .limit(PAGE_SIZE)
      .offset((opts.page - 1) * PAGE_SIZE),
    db.select({ n: count() }).from(contactMessages).where(where),
  ]);
  return { rows, total: total.n };
}

export async function getMessageCounts() {
  const rows = await db
    .select({ status: contactMessages.status, n: count() })
    .from(contactMessages)
    .groupBy(contactMessages.status);
  const byStatus = Object.fromEntries(rows.map((r) => [r.status, r.n])) as Partial<
    Record<MessageStatus, number>
  >;
  const all = rows.reduce((sum, r) => sum + r.n, 0);
  const inbox =
    (byStatus.new ?? 0) + (byStatus.read ?? 0) + (byStatus.replied ?? 0);
  return { byStatus, all, inbox };
}

export async function getMessage(id: string) {
  const [row] = await db
    .select()
    .from(contactMessages)
    .where(eq(contactMessages.id, id))
    .limit(1);
  return row ?? null;
}

/* ------------------------------ Meetings -------------------------------- */

export type MeetingFilter = "upcoming" | "pending" | "past" | "cancelled" | "all";
export const MEETING_FILTERS: MeetingFilter[] = [
  "upcoming",
  "pending",
  "past",
  "cancelled",
  "all",
];

export function parseMeetingFilter(value: string | undefined): MeetingFilter {
  return (MEETING_FILTERS as string[]).includes(value ?? "")
    ? (value as MeetingFilter)
    : "upcoming";
}

function meetingWhere(filter: MeetingFilter, now: Date): SQL | undefined {
  switch (filter) {
    case "upcoming":
      return and(
        inArray(meetings.status, ["pending", "confirmed"]),
        gte(meetings.endsAt, now)
      );
    case "pending":
      return eq(meetings.status, "pending");
    case "past":
      return or(
        inArray(meetings.status, ["completed", "no_show"]),
        and(eq(meetings.status, "confirmed"), lt(meetings.endsAt, now))
      );
    case "cancelled":
      return eq(meetings.status, "cancelled");
    default:
      return undefined;
  }
}

export async function listMeetings(opts: {
  filter: MeetingFilter;
  q?: string;
  page: number;
}) {
  const now = new Date();
  const conditions: SQL[] = [];
  const base = meetingWhere(opts.filter, now);
  if (base) conditions.push(base);
  if (opts.q) {
    const term = `%${escapeLike(opts.q)}%`;
    conditions.push(
      or(
        ilike(meetings.name, term),
        ilike(meetings.email, term),
        ilike(meetings.topic, term)
      )!
    );
  }
  const where = conditions.length ? and(...conditions) : undefined;
  const order =
    opts.filter === "upcoming" || opts.filter === "pending"
      ? asc(meetings.startsAt)
      : desc(meetings.startsAt);

  const [rows, [total]] = await Promise.all([
    db
      .select()
      .from(meetings)
      .where(where)
      .orderBy(order)
      .limit(PAGE_SIZE)
      .offset((opts.page - 1) * PAGE_SIZE),
    db.select({ n: count() }).from(meetings).where(where),
  ]);
  return { rows, total: total.n };
}

export async function getMeetingCounts() {
  const now = new Date();
  const result: Record<MeetingFilter, number> = {
    upcoming: 0,
    pending: 0,
    past: 0,
    cancelled: 0,
    all: 0,
  };
  await Promise.all(
    MEETING_FILTERS.map(async (filter) => {
      const [row] = await db
        .select({ n: count() })
        .from(meetings)
        .where(meetingWhere(filter, now));
      result[filter] = row.n;
    })
  );
  return result;
}

export async function getMeeting(id: string) {
  const [row] = await db.select().from(meetings).where(eq(meetings.id, id)).limit(1);
  return row ?? null;
}

/* ------------------------------ Dashboard ------------------------------- */

export async function getDashboard() {
  const now = new Date();
  const since = new Date(now.getTime() - 13 * 86_400_000);
  since.setUTCHours(0, 0, 0, 0);
  const weekAhead = new Date(now.getTime() + 7 * 86_400_000);

  const [
    [unread],
    [pending],
    [week],
    [messages30],
    recentMessages,
    upcoming,
    messageDays,
    meetingDays,
  ] = await Promise.all([
    db.select({ n: count() }).from(contactMessages).where(eq(contactMessages.status, "new")),
    db
      .select({ n: count() })
      .from(meetings)
      .where(and(eq(meetings.status, "pending"), gte(meetings.endsAt, now))),
    db
      .select({ n: count() })
      .from(meetings)
      .where(
        and(
          eq(meetings.status, "confirmed"),
          gte(meetings.endsAt, now),
          lt(meetings.startsAt, weekAhead)
        )
      ),
    db
      .select({ n: count() })
      .from(contactMessages)
      .where(
        and(
          ne(contactMessages.status, "spam"),
          gte(contactMessages.createdAt, new Date(now.getTime() - 30 * 86_400_000))
        )
      ),
    db
      .select()
      .from(contactMessages)
      .where(ne(contactMessages.status, "spam"))
      .orderBy(desc(contactMessages.createdAt))
      .limit(5),
    db
      .select()
      .from(meetings)
      .where(and(inArray(meetings.status, ["pending", "confirmed"]), gte(meetings.endsAt, now)))
      .orderBy(asc(meetings.startsAt))
      .limit(5),
    db
      .select({
        day: sql<string>`to_char(${contactMessages.createdAt} at time zone 'UTC', 'YYYY-MM-DD')`,
        n: count(),
      })
      .from(contactMessages)
      .where(gte(contactMessages.createdAt, since))
      .groupBy(sql`1`),
    db
      .select({
        day: sql<string>`to_char(${meetings.createdAt} at time zone 'UTC', 'YYYY-MM-DD')`,
        n: count(),
      })
      .from(meetings)
      .where(gte(meetings.createdAt, since))
      .groupBy(sql`1`),
  ]);

  const msgMap = new Map(messageDays.map((r) => [r.day, r.n]));
  const meetMap = new Map(meetingDays.map((r) => [r.day, r.n]));
  const activity = Array.from({ length: 14 }, (_, i) => {
    const d = new Date(since.getTime() + i * 86_400_000);
    const key = d.toISOString().slice(0, 10);
    return { day: key, messages: msgMap.get(key) ?? 0, meetings: meetMap.get(key) ?? 0 };
  });

  return {
    unread: unread.n,
    pending: pending.n,
    thisWeek: week.n,
    messages30: messages30.n,
    recentMessages,
    upcoming,
    activity,
  };
}
