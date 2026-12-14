import Link from "next/link";

import { Icon } from "@/components/admin/icons";
import {
  FilterTabs,
  Pagination,
  SearchForm,
  parsePage,
} from "@/components/admin/ListControls";
import { Avatar, Badge, EmptyState, PageHeader, Panel } from "@/components/admin/ui";
import { MESSAGE_STATUS_META, relativeTime } from "@/lib/admin/format";
import {
  PAGE_SIZE,
  getMessageCounts,
  listMessages,
  parseMessageFilter,
} from "@/lib/admin/queries";
import { requirePermission } from "@/lib/auth/dal";

export const metadata = { title: "Messages" };

export default async function MessagesPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string; page?: string }>;
}) {
  await requirePermission("messages:read");
  const sp = await searchParams;
  const filter = parseMessageFilter(sp.status);
  const q = sp.q?.trim().slice(0, 100) || undefined;
  const page = parsePage(sp.page);

  const [{ rows, total }, counts] = await Promise.all([
    listMessages({ filter, q, page }),
    getMessageCounts(),
  ]);

  const tabs = [
    { value: "inbox", label: "Inbox", count: counts.inbox, isDefault: true },
    { value: "new", label: "New", count: counts.byStatus.new ?? 0 },
    { value: "replied", label: "Replied", count: counts.byStatus.replied ?? 0 },
    { value: "archived", label: "Archived", count: counts.byStatus.archived ?? 0 },
    { value: "spam", label: "Spam", count: counts.byStatus.spam ?? 0 },
    { value: "all", label: "All", count: counts.all },
  ];

  return (
    <>
      <PageHeader
        eyebrow="Inbox"
        title="Messages"
        description="Conversations started from the contact form on your site."
      />

      <Panel flush>
        <div className="flex flex-col gap-3 border-b border-(--border) p-4 lg:flex-row lg:items-center lg:justify-between">
          <FilterTabs base="/admin/messages" active={filter} q={q} tabs={tabs} />
          <SearchForm
            action="/admin/messages"
            q={q}
            status={filter === "inbox" ? undefined : filter}
            placeholder="Search name, email or text…"
          />
        </div>

        {rows.length === 0 ? (
          <EmptyState
            icon="inbox"
            title={q ? "No messages match your search" : "Nothing here yet"}
            description={
              q
                ? "Try a different keyword or clear the filters."
                : "When someone writes to you through the site, it lands here."
            }
            action={
              q ? (
                <Link href="/admin/messages" className="text-sm font-medium text-(--accent-primary) hover:underline">
                  Clear search
                </Link>
              ) : undefined
            }
          />
        ) : (
          <ul className="divide-y divide-(--border)">
            {rows.map((m) => {
              const meta = MESSAGE_STATUS_META[m.status];
              const unread = m.status === "new";
              return (
                <li key={m.id}>
                  <Link
                    href={`/admin/messages/${m.id}`}
                    className="group relative flex items-center gap-4 px-5 py-4 transition-colors hover:bg-(--hover-bg)"
                  >
                    {unread && (
                      <span
                        className="absolute inset-y-3 start-0 w-0.5 rounded-full"
                        style={{ background: "var(--grad)" }}
                      />
                    )}
                    <Avatar name={m.name} size={40} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p className={`truncate text-sm text-(--foreground) ${unread ? "font-semibold" : "font-medium"}`}>
                          {m.name}
                        </p>
                        <span className="hidden truncate text-xs text-(--foreground-subtle) sm:inline">
                          {m.email}
                        </span>
                        {m.locale === "fa" && <Badge>FA</Badge>}
                      </div>
                      <p className="mt-0.5 truncate text-sm text-(--foreground-muted)">
                        <span className={unread ? "font-medium text-(--foreground)" : "text-(--foreground-secondary)"}>
                          {m.subject}
                        </span>
                        <span className="text-(--foreground-subtle)"> — {m.message}</span>
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1.5">
                      <span className="font-mono-x text-[11px] text-(--foreground-subtle)">
                        {relativeTime(m.createdAt)}
                      </span>
                      <Badge tone={meta.tone} dot>
                        {meta.label}
                      </Badge>
                    </div>
                    <Icon
                      name="chevronRight"
                      size={16}
                      className="hidden shrink-0 text-(--foreground-subtle) transition-transform group-hover:translate-x-0.5 sm:block rtl:rotate-180"
                    />
                  </Link>
                </li>
              );
            })}
          </ul>
        )}

        <Pagination
          base="/admin/messages"
          page={page}
          total={total}
          pageSize={PAGE_SIZE}
          params={{ status: filter === "inbox" ? undefined : filter, q }}
        />
      </Panel>
    </>
  );
}
