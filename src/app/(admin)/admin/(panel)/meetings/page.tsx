import Link from "next/link";

import { Icon } from "@/components/admin/icons";
import {
  FilterTabs,
  Pagination,
  SearchForm,
  parsePage,
} from "@/components/admin/ListControls";
import { Avatar, Badge, EmptyState, PageHeader, Panel } from "@/components/admin/ui";
import {
  MEETING_STATUS_META,
  fmtDate,
  fmtTime,
  relativeTime,
  tzAbbr,
} from "@/lib/admin/format";
import {
  PAGE_SIZE,
  getMeetingCounts,
  listMeetings,
  parseMeetingFilter,
} from "@/lib/admin/queries";
import { requirePermission } from "@/lib/auth/dal";
import { getBookingSettings } from "@/lib/booking/settings";

export const metadata = { title: "Meetings" };

export default async function MeetingsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string; page?: string }>;
}) {
  await requirePermission("meetings:read");
  const sp = await searchParams;
  const filter = parseMeetingFilter(sp.status);
  const q = sp.q?.trim().slice(0, 100) || undefined;
  const page = parsePage(sp.page);

  const [{ rows, total }, counts, settings] = await Promise.all([
    listMeetings({ filter, q, page }),
    getMeetingCounts(),
    getBookingSettings(),
  ]);
  const tz = settings.timezone;

  const tabs = [
    { value: "upcoming", label: "Upcoming", count: counts.upcoming, isDefault: true },
    { value: "pending", label: "Pending", count: counts.pending },
    { value: "past", label: "Past", count: counts.past },
    { value: "cancelled", label: "Cancelled", count: counts.cancelled },
    { value: "all", label: "All", count: counts.all },
  ];

  return (
    <>
      <PageHeader
        eyebrow="Inbox"
        title="Meetings"
        description={`Bookings made on your site. Times are shown in ${tz} (${tzAbbr(new Date(), tz)}).`}
        actions={
          <Link
            href="/admin/availability"
            className="glass flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-medium text-(--foreground) transition-colors hover:border-(--border-hover)"
          >
            <Icon name="clock" size={16} /> Availability
          </Link>
        }
      />

      <Panel flush>
        <div className="flex flex-col gap-3 border-b border-(--border) p-4 lg:flex-row lg:items-center lg:justify-between">
          <FilterTabs base="/admin/meetings" active={filter} q={q} tabs={tabs} />
          <SearchForm
            action="/admin/meetings"
            q={q}
            status={filter === "upcoming" ? undefined : filter}
            placeholder="Search guest or topic…"
          />
        </div>

        {rows.length === 0 ? (
          <EmptyState
            icon="calendar"
            title={q ? "No meetings match your search" : "No meetings here"}
            description={
              q
                ? "Try a different keyword."
                : "Once someone books a slot, it will appear in this list."
            }
          />
        ) : (
          <ul className="divide-y divide-(--border)">
            {rows.map((m) => {
              const meta = MEETING_STATUS_META[m.status];
              return (
                <li key={m.id}>
                  <Link
                    href={`/admin/meetings/${m.id}`}
                    className="group flex items-center gap-4 px-5 py-4 transition-colors hover:bg-(--hover-bg)"
                  >
                    <div className="font-mono-x w-24 shrink-0">
                      <p className="text-sm font-semibold text-(--foreground)">
                        {fmtTime(m.startsAt, tz)}
                      </p>
                      <p className="text-[11px] text-(--foreground-subtle)">
                        {fmtDate(m.startsAt, tz)}
                      </p>
                    </div>
                    <Avatar name={m.name} size={38} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-(--foreground)">
                        {m.name}
                      </p>
                      <p className="truncate text-xs text-(--foreground-muted)">
                        {m.topic || m.email}
                      </p>
                    </div>
                    <div className="hidden items-center gap-3 sm:flex">
                      <span className="font-mono-x text-[11px] text-(--foreground-subtle)">
                        {m.durationMinutes} min
                      </span>
                      {m.meetLink && (
                        <span title="Google Meet link ready" className="text-(--accent-green)">
                          <Icon name="video" size={16} />
                        </span>
                      )}
                      {m.calendarError && (
                        <span title="Calendar sync problem" className="text-(--accent-amber)">
                          <Icon name="alert" size={16} />
                        </span>
                      )}
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1.5">
                      <Badge tone={meta.tone} dot>
                        {meta.label}
                      </Badge>
                      {(m.status === "pending" || m.status === "confirmed") && (
                        <span className="font-mono-x text-[10px] text-(--foreground-subtle)">
                          {relativeTime(m.startsAt)}
                        </span>
                      )}
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}

        <Pagination
          base="/admin/meetings"
          page={page}
          total={total}
          pageSize={PAGE_SIZE}
          params={{ status: filter === "upcoming" ? undefined : filter, q }}
        />
      </Panel>
    </>
  );
}
