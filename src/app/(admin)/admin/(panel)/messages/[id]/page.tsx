import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";

import {
  MarkRead,
  MessageActions,
  MessageNote,
} from "@/components/admin/MessageActions";
import { Icon } from "@/components/admin/icons";
import { Avatar, Badge, Meta, Panel } from "@/components/admin/ui";
import { MESSAGE_STATUS_META, fmtDateTime, relativeTime } from "@/lib/admin/format";
import { getMessage } from "@/lib/admin/queries";
import { requirePermission } from "@/lib/auth/dal";
import { can } from "@/lib/auth/permissions";
import { getBookingSettings } from "@/lib/booking/settings";

export const metadata = { title: "Message" };

export default async function MessageDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requirePermission("messages:read");
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();

  const [message, settings] = await Promise.all([getMessage(id), getBookingSettings()]);
  if (!message) notFound();

  const canWrite = can(user.role, "messages:write");
  const meta = MESSAGE_STATUS_META[message.status];

  return (
    <>
      <MarkRead id={message.id} enabled={canWrite && message.status === "new"} />

      <Link
        href="/admin/messages"
        className="mb-6 inline-flex items-center gap-2 text-sm text-(--foreground-muted) transition-colors hover:text-(--foreground)"
      >
        <Icon name="chevronLeft" size={16} className="rtl:rotate-180" /> Back to messages
      </Link>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-6">
          <Panel>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-center gap-4">
                <Avatar name={message.name} size={48} />
                <div>
                  <p className="font-display text-lg font-semibold text-(--foreground)">
                    {message.name}
                  </p>
                  <a
                    href={`mailto:${message.email}`}
                    className="text-sm text-(--accent-primary) hover:underline"
                  >
                    {message.email}
                  </a>
                </div>
              </div>
              <Badge tone={meta.tone} dot>
                {meta.label}
              </Badge>
            </div>

            <h1 className="font-display mt-6 text-xl font-semibold tracking-tight text-(--foreground) sm:text-2xl">
              {message.subject}
            </h1>
            <p className="font-mono-x mt-1.5 text-[11px] text-(--foreground-subtle)">
              {fmtDateTime(message.createdAt, settings.timezone)} ·{" "}
              {relativeTime(message.createdAt)}
            </p>

            <div
              className="mt-6 whitespace-pre-wrap wrap-break-word rounded-xl border border-(--border) bg-(--tag-default-bg) p-5 text-[15px] leading-relaxed text-(--foreground-secondary)"
              dir="auto"
            >
              {message.message}
            </div>
          </Panel>

          <Panel title="Internal note" description="Never shown to the sender">
            <MessageNote id={message.id} initial={message.note ?? ""} canWrite={canWrite} />
          </Panel>
        </div>

        <aside className="space-y-6">
          <Panel title="Actions">
            <MessageActions
              id={message.id}
              status={message.status}
              email={message.email}
              subject={message.subject}
              canWrite={canWrite}
              canDelete={can(user.role, "messages:delete")}
            />
          </Panel>

          <Panel title="Details">
            <dl className="space-y-4">
              <Meta label="Received">
                {fmtDateTime(message.createdAt, settings.timezone)}
              </Meta>
              <Meta label="Language">
                {message.locale === "fa" ? "Persian (fa)" : "English (en)"}
              </Meta>
              <Meta label="Browser">
                <span className="line-clamp-2 break-all text-xs text-(--foreground-muted)">
                  {message.userAgent ?? "Unknown"}
                </span>
              </Meta>
            </dl>
          </Panel>
        </aside>
      </div>
    </>
  );
}
