import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  integer,
  jsonb,
  pgTable,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

/**
 * Enumerations are stored as constrained text rather than native Postgres
 * enums: they are trivial to extend later without an ALTER TYPE migration.
 */
export const USER_ROLES = ["owner", "admin", "viewer"] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const MESSAGE_STATUSES = [
  "new",
  "read",
  "replied",
  "archived",
  "spam",
] as const;
export type MessageStatus = (typeof MESSAGE_STATUSES)[number];

export const MEETING_STATUSES = [
  "pending",
  "confirmed",
  "completed",
  "cancelled",
  "no_show",
] as const;
export type MeetingStatus = (typeof MEETING_STATUSES)[number];

const id = () => uuid("id").primaryKey().defaultRandom();
const createdAt = () =>
  timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const updatedAt = () =>
  timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date());

/* -------------------------------------------------------------------------- */
/*  Auth                                                                      */
/* -------------------------------------------------------------------------- */

export const users = pgTable(
  "users",
  {
    id: id(),
    /** Always stored lower-cased. */
    email: text("email").notNull(),
    name: text("name").notNull(),
    passwordHash: text("password_hash").notNull(),
    role: text("role", { enum: USER_ROLES }).notNull().default("viewer"),
    /** Set when an owner issued a temporary password. */
    mustChangePassword: boolean("must_change_password").notNull().default(false),
    disabledAt: timestamp("disabled_at", { withTimezone: true }),
    lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    uniqueIndex("users_email_key").on(t.email),
    check(
      "users_role_check",
      sql`${t.role} in ('owner', 'admin', 'viewer')`
    ),
  ]
);

export const sessions = pgTable(
  "sessions",
  {
    id: id(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    /** SHA-256 of the cookie token; the raw token is never stored. */
    tokenHash: text("token_hash").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    ipHash: text("ip_hash"),
    userAgent: text("user_agent"),
    createdAt: createdAt(),
  },
  (t) => [
    uniqueIndex("sessions_token_hash_key").on(t.tokenHash),
    index("sessions_user_id_idx").on(t.userId),
    index("sessions_expires_at_idx").on(t.expiresAt),
  ]
);

/* -------------------------------------------------------------------------- */
/*  Contact                                                                   */
/* -------------------------------------------------------------------------- */

export const contactMessages = pgTable(
  "contact_messages",
  {
    id: id(),
    name: text("name").notNull(),
    email: text("email").notNull(),
    subject: text("subject").notNull(),
    message: text("message").notNull(),
    locale: text("locale").notNull().default("en"),
    status: text("status", { enum: MESSAGE_STATUSES }).notNull().default("new"),
    /** Private note, only visible in the admin panel. */
    note: text("note"),
    ipHash: text("ip_hash"),
    userAgent: text("user_agent"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index("contact_messages_status_created_idx").on(t.status, t.createdAt),
    index("contact_messages_created_idx").on(t.createdAt),
    check(
      "contact_messages_status_check",
      sql`${t.status} in ('new', 'read', 'replied', 'archived', 'spam')`
    ),
  ]
);

/* -------------------------------------------------------------------------- */
/*  Scheduling                                                                */
/* -------------------------------------------------------------------------- */

export const meetings = pgTable(
  "meetings",
  {
    id: id(),
    /** Unguessable token for the guest's self-service "manage" link. */
    publicToken: text("public_token").notNull(),
    name: text("name").notNull(),
    email: text("email").notNull(),
    topic: text("topic"),
    notes: text("notes"),
    /** Guest's IANA timezone at the time of booking. */
    guestTimezone: text("guest_timezone").notNull(),
    locale: text("locale").notNull().default("en"),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    endsAt: timestamp("ends_at", { withTimezone: true }).notNull(),
    durationMinutes: integer("duration_minutes").notNull(),
    status: text("status", { enum: MEETING_STATUSES })
      .notNull()
      .default("pending"),
    cancelReason: text("cancel_reason"),
    cancelledBy: text("cancelled_by", { enum: ["guest", "admin"] }),
    meetLink: text("meet_link"),
    googleEventId: text("google_event_id"),
    /** Last Google Calendar sync failure, surfaced in the admin panel. */
    calendarError: text("calendar_error"),
    ipHash: text("ip_hash"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    uniqueIndex("meetings_public_token_key").on(t.publicToken),
    index("meetings_starts_at_idx").on(t.startsAt),
    index("meetings_status_starts_idx").on(t.status, t.startsAt),
    index("meetings_email_idx").on(t.email),
    check("meetings_range_check", sql`${t.endsAt} > ${t.startsAt}`),
    check(
      "meetings_status_check",
      sql`${t.status} in ('pending', 'confirmed', 'completed', 'cancelled', 'no_show')`
    ),
    // NOTE: the "no overlapping active meetings" exclusion constraint cannot be
    // expressed here; it lives in a hand-written migration (see /drizzle).
  ]
);

/** Recurring weekly working hours, in the host's timezone. */
export const availabilityRules = pgTable(
  "availability_rules",
  {
    id: id(),
    /** 0 = Sunday … 6 = Saturday (same as `Date#getDay`). */
    weekday: smallint("weekday").notNull(),
    startMinute: integer("start_minute").notNull(),
    endMinute: integer("end_minute").notNull(),
  },
  (t) => [
    index("availability_rules_weekday_idx").on(t.weekday),
    check("availability_rules_weekday_check", sql`${t.weekday} between 0 and 6`),
    check(
      "availability_rules_range_check",
      sql`${t.startMinute} >= 0 and ${t.endMinute} <= 1440 and ${t.startMinute} < ${t.endMinute}`
    ),
  ]
);

/** One-off unavailable windows (holidays, travel, appointments). */
export const availabilityBlocks = pgTable(
  "availability_blocks",
  {
    id: id(),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    endsAt: timestamp("ends_at", { withTimezone: true }).notNull(),
    reason: text("reason"),
    createdBy: uuid("created_by").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: createdAt(),
  },
  (t) => [
    index("availability_blocks_range_idx").on(t.startsAt, t.endsAt),
    check("availability_blocks_range_check", sql`${t.endsAt} > ${t.startsAt}`),
  ]
);

/* -------------------------------------------------------------------------- */
/*  Infrastructure                                                            */
/* -------------------------------------------------------------------------- */

/** Tiny key/value store for booking settings and the Google connection. */
export const appSettings = pgTable("app_settings", {
  key: text("key").primaryKey(),
  value: jsonb("value").notNull(),
  updatedAt: updatedAt(),
});

/** Fixed-window rate limiter (contact form, booking, login). */
export const rateLimits = pgTable("rate_limits", {
  key: text("key").primaryKey(),
  count: integer("count").notNull().default(0),
  resetAt: timestamp("reset_at", { withTimezone: true }).notNull(),
});

export type User = typeof users.$inferSelect;
export type ContactMessage = typeof contactMessages.$inferSelect;
export type Meeting = typeof meetings.$inferSelect;
export type AvailabilityRule = typeof availabilityRules.$inferSelect;
export type AvailabilityBlock = typeof availabilityBlocks.$inferSelect;
