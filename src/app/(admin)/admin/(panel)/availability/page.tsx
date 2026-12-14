import Link from "next/link";
import { asc, gte } from "drizzle-orm";

import { AvailabilityEditor, type DayRanges } from "@/components/admin/AvailabilityEditor";
import { BlocksManager } from "@/components/admin/BlocksManager";
import { BookingSettingsForm } from "@/components/admin/BookingSettingsForm";
import { Icon } from "@/components/admin/icons";
import { PageHeader, Panel } from "@/components/admin/ui";
import { db } from "@/db";
import { availabilityBlocks, availabilityRules } from "@/db/schema";
import { fmtDateTime } from "@/lib/admin/format";
import { requirePermission } from "@/lib/auth/dal";
import { getBookingSettings } from "@/lib/booking/settings";
import { minutesToHHMM } from "@/lib/time";

export const metadata = { title: "Availability" };

export default async function AvailabilityPage() {
  await requirePermission("availability:manage");

  const [settings, rules, blocks] = await Promise.all([
    getBookingSettings(),
    db.select().from(availabilityRules).orderBy(asc(availabilityRules.startMinute)),
    db
      .select()
      .from(availabilityBlocks)
      .where(gte(availabilityBlocks.endsAt, new Date()))
      .orderBy(asc(availabilityBlocks.startsAt)),
  ]);

  const initial: DayRanges = {};
  for (const r of rules) {
    (initial[r.weekday] ??= []).push({
      start: minutesToHHMM(r.startMinute),
      end: minutesToHHMM(r.endMinute),
    });
  }

  const timezones = Intl.supportedValuesOf("timeZone");
  if (!timezones.includes(settings.timezone)) timezones.unshift(settings.timezone);
  if (!timezones.includes("UTC")) timezones.unshift("UTC");

  const tz = settings.timezone;
  const noHours = rules.length === 0;

  return (
    <>
      <PageHeader
        eyebrow="Schedule"
        title="Availability"
        description="Decide when people can book time with you. Existing meetings and your Google Calendar busy times are excluded automatically."
        actions={
          <Link
            href="/en/book"
            target="_blank"
            className="glass flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-medium text-(--foreground) transition-colors hover:border-(--border-hover)"
          >
            Preview booking page <Icon name="external" size={14} />
          </Link>
        }
      />

      {noHours && (
        <div className="mb-6 flex items-center gap-3 rounded-xl border border-(--accent-amber)/30 bg-(--accent-amber)/10 px-4 py-3 text-sm text-(--foreground-secondary)">
          <Icon name="alert" size={16} className="text-(--accent-amber)" />
          No weekly hours are set, so nobody can book yet. Turn on the days you work below.
        </div>
      )}

      <div className="space-y-6">
        <Panel
          title="Weekly hours"
          description={`Recurring availability in ${tz}`}
          flush
        >
          <AvailabilityEditor initial={initial} canEdit />
        </Panel>

        <Panel title="Booking rules" flush>
          <BookingSettingsForm initial={settings} timezones={timezones} canEdit />
        </Panel>

        <Panel
          title="Time off"
          description="One-off blocks that override your weekly hours"
          flush
        >
          <BlocksManager
            timezone={tz}
            canEdit
            blocks={blocks.map((b) => ({
              id: b.id,
              reason: b.reason,
              label: `${fmtDateTime(b.startsAt, tz)} → ${fmtDateTime(b.endsAt, tz)}`,
            }))}
          />
        </Panel>
      </div>
    </>
  );
}
