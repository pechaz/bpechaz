import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";

import { Icon } from "@/components/admin/icons";
import { MeetingActions } from "@/components/admin/MeetingActions";
import { Avatar, Badge, Meta, Panel } from "@/components/admin/ui";
import {
  MEETING_STATUS_META,
  fmtDate,
  fmtDateTime,
  fmtTime,
  relativeTime,
  tzAbbr,
} from "@/lib/admin/format";
import { getMeeting } from "@/lib/admin/queries";
import { requirePermission } from "@/lib/auth/dal";
import { can } from "@/lib/auth/permissions";
import { getBookingSettings } from "@/lib/booking/settings";
import { isCalendarConnected } from "@/lib/booking/meetings";
import { siteUrl } from "@/lib/site-url";

export const metadata = { title: "Meeting" };

export default async function MeetingDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requirePermission("meetings:read");
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();

  const [meeting, settings, connected] = await Promise.all([
    getMeeting(id),
    getBookingSettings(),
    isCalendarConnected(),
  ]);
  if (!meeting) notFound();

  const tz = settings.timezone;
  const meta = MEETING_STATUS_META[meeting.status];
  const ended = meeting.endsAt <= new Date();
  const guestStart = fmtDateTime(meeting.startsAt, meeting.guestTimezone);
  const manageUrl = `${siteUrl()}/${meeting.locale}/book/manage/${meeting.publicToken}`;

  return (
    <>
      <Link
        href="/admin/meetings"
        className="mb-6 inline-flex items-center gap-2 text-sm text-(--foreground-muted) transition-colors hover:text-(--foreground)"
      >
        <Icon name="chevronLeft" size={16} className="rtl:rotate-180" /> Back to meetings
      </Link>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-6">
          <Panel>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-center gap-4">
                <Avatar name={meeting.name} size={48} />
                <div>
                  <h1 className="font-display text-lg font-semibold text-(--foreground)">
                    {meeting.name}
                  </h1>
                  <a
                    href={`mailto:${meeting.email}`}
                    className="text-sm text-(--accent-primary) hover:underline"
                  >
                    {meeting.email}
                  </a>
                </div>
              </div>
              <Badge tone={meta.tone} dot>
                {meta.label}
              </Badge>
            </div>

            <div className="mt-6 grid gap-4 rounded-xl border border-(--border) bg-(--tag-default-bg) p-5 sm:grid-cols-2">
              <div>
                <p className="font-mono-x text-[11px] uppercase tracking-[0.14em] text-(--foreground-subtle)">
                  Your time · {tzAbbr(meeting.startsAt, tz)}
                </p>
                <p className="font-display mt-1.5 text-2xl font-semibold tracking-tight text-(--foreground)">
                  {fmtTime(meeting.startsAt, tz)}
                  <span className="text-(--foreground-subtle)"> – </span>
                  {fmtTime(meeting.endsAt, tz)}
                </p>
                <p className="mt-1 text-sm text-(--foreground-muted)">
                  {fmtDate(meeting.startsAt, tz)} · {meeting.durationMinutes} min
                </p>
              </div>
              <div>
                <p className="font-mono-x text-[11px] uppercase tracking-[0.14em] text-(--foreground-subtle)">
                  Guest time · {meeting.guestTimezone}
                </p>
                <p className="mt-1.5 text-sm text-(--foreground)">{guestStart}</p>
                <p className="mt-1 text-sm text-(--foreground-muted)">
                  {["pending", "confirmed"].includes(meeting.status)
                    ? relativeTime(meeting.startsAt)
                    : ""}
                </p>
              </div>
            </div>

            <dl className="mt-6 space-y-5">
              <Meta label="Topic">{meeting.topic || <span className="text-(--foreground-subtle)">Not provided</span>}</Meta>
              <Meta label="Notes from guest">
                {meeting.notes ? (
                  <span className="whitespace-pre-wrap wrap-break-word" dir="auto">
                    {meeting.notes}
                  </span>
                ) : (
                  <span className="text-(--foreground-subtle)">Not provided</span>
                )}
              </Meta>
              {meeting.status === "cancelled" && (
                <Meta label="Cancelled">
                  by {meeting.cancelledBy === "guest" ? "the guest" : "you"}
                  {meeting.cancelReason ? ` — “${meeting.cancelReason}”` : ""}
                </Meta>
              )}
            </dl>
          </Panel>

          <Panel title="Google Meet" description="Calendar event and video link">
            {meeting.meetLink ? (
              <div className="flex flex-wrap items-center gap-3">
                <a
                  href={meeting.meetLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-gradient inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold"
                >
                  <Icon name="video" size={16} /> Join with Google Meet
                </a>
                <code className="font-mono-x break-all text-xs text-(--foreground-muted)">
                  {meeting.meetLink}
                </code>
              </div>
            ) : (
              <p className="text-sm text-(--foreground-muted)">
                {meeting.status === "pending"
                  ? "A Meet link is created and the invite is sent when you confirm this request."
                  : connected
                    ? "No Meet link yet. Use “Create Meet link” to generate one."
                    : "Google Calendar is not connected, so no Meet link was generated."}
              </p>
            )}
            {meeting.calendarError && (
              <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-(--accent-amber)/30 bg-(--accent-amber)/10 px-3.5 py-3 text-sm text-(--foreground-secondary)">
                <Icon name="alert" size={16} className="mt-0.5 shrink-0 text-(--accent-amber)" />
                <span className="break-words">{meeting.calendarError}</span>
              </div>
            )}
          </Panel>
        </div>

        <aside className="space-y-6">
          {can(user.role, "meetings:write") && (
            <Panel title="Actions">
              <MeetingActions
                id={meeting.id}
                status={meeting.status}
                hasMeetLink={Boolean(meeting.meetLink)}
                calendarConnected={connected}
                ended={ended}
              />
            </Panel>
          )}

          <Panel title="Details">
            <dl className="space-y-4">
              <Meta label="Booked">{fmtDateTime(meeting.createdAt, tz)}</Meta>
              <Meta label="Language">{meeting.locale === "fa" ? "Persian (fa)" : "English (en)"}</Meta>
              <Meta label="Guest manage link">
                <a
                  href={manageUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-(--accent-primary) hover:underline"
                >
                  Open page <Icon name="external" size={13} />
                </a>
              </Meta>
            </dl>
          </Panel>
        </aside>
      </div>
    </>
  );
}
