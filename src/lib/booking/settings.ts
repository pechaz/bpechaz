import "server-only";
import { eq } from "drizzle-orm";
import { z } from "zod";

import { db } from "@/db";
import { appSettings } from "@/db/schema";
import { isValidTimeZone } from "@/lib/time";

export const DURATION_CHOICES = [15, 30, 45, 60, 90] as const;

export const bookingSettingsSchema = z.object({
  enabled: z.boolean(),
  title: z.string().trim().min(2).max(80),
  description: z.string().trim().max(400),
  timezone: z.string().refine(isValidTimeZone, "invalid_timezone"),
  durations: z
    .array(z.number().int().refine((n) => (DURATION_CHOICES as readonly number[]).includes(n)))
    .min(1)
    .max(DURATION_CHOICES.length),
  defaultDuration: z.number().int(),
  bufferMinutes: z.number().int().min(0).max(120),
  minNoticeHours: z.number().int().min(0).max(24 * 14),
  maxDaysAhead: z.number().int().min(1).max(180),
  slotStepMinutes: z.number().int().refine((n) => [15, 30, 60].includes(n)),
  autoConfirm: z.boolean(),
});

export type BookingSettings = z.infer<typeof bookingSettingsSchema>;

export const DEFAULT_BOOKING_SETTINGS: BookingSettings = {
  enabled: true,
  title: "Intro call",
  description:
    "A short video call to talk about a role, a project, or an engineering problem you are stuck on.",
  timezone: "Asia/Tehran",
  durations: [30, 60],
  defaultDuration: 30,
  bufferMinutes: 15,
  minNoticeHours: 12,
  maxDaysAhead: 45,
  slotStepMinutes: 30,
  autoConfirm: true,
};

const KEY = "booking";

export async function getBookingSettings(): Promise<BookingSettings> {
  const [row] = await db
    .select()
    .from(appSettings)
    .where(eq(appSettings.key, KEY))
    .limit(1);

  const parsed = bookingSettingsSchema.safeParse({
    ...DEFAULT_BOOKING_SETTINGS,
    ...(row?.value as object | undefined),
  });
  return parsed.success ? parsed.data : DEFAULT_BOOKING_SETTINGS;
}

export async function saveBookingSettings(settings: BookingSettings) {
  await db
    .insert(appSettings)
    .values({ key: KEY, value: settings })
    .onConflictDoUpdate({
      target: appSettings.key,
      set: { value: settings, updatedAt: new Date() },
    });
}

/** Generic JSON setting helpers (used by the Google integration). */
export async function getSetting<T>(key: string): Promise<T | null> {
  const [row] = await db
    .select()
    .from(appSettings)
    .where(eq(appSettings.key, key))
    .limit(1);
  return (row?.value as T) ?? null;
}

export async function setSetting(key: string, value: unknown) {
  await db
    .insert(appSettings)
    .values({ key, value })
    .onConflictDoUpdate({
      target: appSettings.key,
      set: { value, updatedAt: new Date() },
    });
}

export async function deleteSetting(key: string) {
  await db.delete(appSettings).where(eq(appSettings.key, key));
}
