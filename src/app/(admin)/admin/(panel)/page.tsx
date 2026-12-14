import Link from "next/link";

import { ActivityChart } from "@/components/admin/ActivityChart";
import { Icon } from "@/components/admin/icons";
import {
  Avatar,
  Badge,
  EmptyState,
  PageHeader,
  Panel,
  StatCard,
} from "@/components/admin/ui";
import { getDashboard } from "@/lib/admin/queries";
import {
  MEETING_STATUS_META,
  fmtShortDate,
  fmtTime,
  relativeTime,
  tzAbbr,
} from "@/lib/admin/format";
import { requireUser } from "@/lib/auth/dal";
import { can } from "@/lib/auth/permissions";
import { getBookingSettings } from "@/lib/booking/settings";
import { isCalendarConnected } from "@/lib/booking/meetings";
import { isGoogleConfigured } from "@/lib/google/calendar";

export const metadata = { title: "Dashboard" };

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ denied?: string }>;
}) {
  const user = await requireUser();
  const { denied } = await searchParams;
  const [data, settings, connected] = await Promise.all([
    getDashboard(),
    getBookingSettings(),
    isCalendarConnected(),
  ]);
  const tz = settings.timezone;
  const hour = Number(
    new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "numeric", hourCycle: "h23" }).format(new Date())
  );
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const next = data.upcoming[0];

  return (
    <>
      <PageHeader
        eyebrow="Overview"
        title={`${greeting}, ${user.name.split(" ")[0]}`}
        description={
          next
            ? `Your next meeting is with ${next.name} ${relativeTime(next.startsAt)}.`
            : "Nothing is scheduled right now."
        }
      />

      {denied && (
        <div className="mb-6 flex items-center gap-3 rounded-xl border border-(--danger-text)/30 bg-(--danger-text)/10 px-4 py-3 text-sm text-(--danger-text)">
          <Icon name="shield" size={16} />
          Your role does not have access to that page.
        </div>
      )}

      {!connected && can(user.role, "integrations:manage") && (
        <Link
          href="/admin/settings"
          className="glass group mb-6 flex items-center gap-4 rounded-2xl p-4 transition-colors hover:border-(--border-hover)"
        >
          <span
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
            style={{
              background: "color-mix(in srgb, var(--accent-amber) 16%, transparent)",
              color: "var(--accent-amber)",
            }}
          >
            <Icon name="video" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-(--foreground)">
              Google Calendar is not connected
            </p>
            <p className="text-xs text-(--foreground-muted)">
              {isGoogleConfigured()
                ? "Connect it so bookings get a Google Meet link and busy times are respected."
                : "Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET to the environment, then connect."}
            </p>
          </div>
          <Icon
            name="arrowRight"
            className="text-(--foreground-subtle) transition-transform group-hover:translate-x-1 rtl:rotate-180"
          />
        </Link>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Unread messages"
          value={data.unread}
          hint="Waiting in your inbox"
          icon="mail"
          tone="violet"
          href="/admin/messages?status=new"
        />
        <StatCard
          label="Pending requests"
          value={data.pending}
          hint="Meetings awaiting approval"
          icon="clock"
          tone="warning"
          href="/admin/meetings?status=pending"
        />
        <StatCard
          label="Next 7 days"
          value={data.thisWeek}
          hint="Confirmed meetings"
          icon="calendar"
          tone="success"
          href="/admin/meetings"
        />
        <StatCard
          label="Messages · 30d"
          value={data.messages30}
          hint="Excluding spam"
          icon="inbox"
          tone="cyan"
          href="/admin/messages?status=all"
        />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Panel title="Activity" description="Last 14 days (UTC)">
          <ActivityChart data={data.activity} />
        </Panel>

        <Panel
          title="Upcoming meetings"
          description={`Times shown in ${tz} (${tzAbbr(new Date(), tz)})`}
          actions={
            <Link href="/admin/meetings" className="text-xs font-medium text-(--accent-primary) hover:underline">
              View all
            </Link>
          }
          flush
        >
          {data.upcoming.length === 0 ? (
            <EmptyState
              icon="calendar"
              title="No upcoming meetings"
              description="New bookings will show up here."
            />
          ) : (
            <ul className="divide-y divide-(--border)">
              {data.upcoming.map((m) => {
                const meta = MEETING_STATUS_META[m.status];
                return (
                  <li key={m.id}>
                    <Link
                      href={`/admin/meetings/${m.id}`}
                      className="flex items-center gap-3 px-5 py-3.5 transition-colors hover:bg-(--hover-bg)"
                    >
                      <div className="font-mono-x w-14 shrink-0 text-center">
                        <p className="text-[10px] uppercase tracking-wider text-(--foreground-subtle)">
                          {fmtShortDate(m.startsAt, tz)}
                        </p>
                        <p className="text-sm font-semibold text-(--foreground)">
                          {fmtTime(m.startsAt, tz)}
                        </p>
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-(--foreground)">{m.name}</p>
                        <p className="truncate text-xs text-(--foreground-muted)">
                          {m.durationMinutes} min · {m.topic || m.email}
                        </p>
                      </div>
                      <Badge tone={meta.tone} dot>
                        {meta.label}
                      </Badge>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>
      </div>

      <Panel
        className="mt-6"
        title="Recent messages"
        actions={
          <Link href="/admin/messages" className="text-xs font-medium text-(--accent-primary) hover:underline">
            Open inbox
          </Link>
        }
        flush
      >
        {data.recentMessages.length === 0 ? (
          <EmptyState
            icon="mail"
            title="No messages yet"
            description="Submissions from the contact form will appear here."
          />
        ) : (
          <ul className="divide-y divide-(--border)">
            {data.recentMessages.map((m) => (
              <li key={m.id}>
                <Link
                  href={`/admin/messages/${m.id}`}
                  className="flex items-center gap-4 px-5 py-3.5 transition-colors hover:bg-(--hover-bg)"
                >
                  <Avatar name={m.name} size={36} />
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-2 text-sm text-(--foreground)">
                      <span className={m.status === "new" ? "font-semibold" : "font-medium"}>
                        {m.name}
                      </span>
                      {m.status === "new" && <Badge tone="primary">New</Badge>}
                    </p>
                    <p className="truncate text-xs text-(--foreground-muted)">
                      <span className="text-(--foreground-secondary)">{m.subject}</span> — {m.message}
                    </p>
                  </div>
                  <span className="font-mono-x hidden shrink-0 text-[11px] text-(--foreground-subtle) sm:block">
                    {relativeTime(m.createdAt)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </>
  );
}
