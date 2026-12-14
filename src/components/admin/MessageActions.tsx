"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import {
  deleteMessage,
  saveMessageNote,
  setMessageStatus,
} from "@/actions/admin/messages";
import { Button, ButtonLink } from "@/components/atomic/atoms/Button";
import type { MessageStatus } from "@/db/schema";

import { Icon, type IconName } from "./icons";
import { useRunAction } from "./toast";
import { inputClass } from "./ui";

export function MarkRead({ id, enabled }: { id: string; enabled: boolean }) {
  const done = useRef(false);
  useEffect(() => {
    if (!enabled || done.current) return;
    done.current = true;
    void setMessageStatus(id, "read");
  }, [id, enabled]);
  return null;
}

const STATUS_BUTTONS: {
  status: MessageStatus;
  label: string;
  icon: IconName;
}[] = [
  { status: "replied", label: "Mark as replied", icon: "reply" },
  { status: "read", label: "Mark as read", icon: "check" },
  { status: "new", label: "Mark as unread", icon: "mail" },
  { status: "archived", label: "Archive", icon: "archive" },
  { status: "spam", label: "Mark as spam", icon: "ban" },
];

export function MessageActions({
  id,
  status,
  email,
  subject,
  canWrite,
  canDelete,
}: {
  id: string;
  status: MessageStatus;
  email: string;
  subject: string;
  canWrite: boolean;
  canDelete: boolean;
}) {
  const router = useRouter();
  const { run, pending } = useRunAction();
  const [confirming, setConfirming] = useState(false);

  const reply = `mailto:${email}?subject=${encodeURIComponent(
    subject.toLowerCase().startsWith("re:") ? subject : `Re: ${subject}`
  )}`;

  return (
    <div className="space-y-2">
      <ButtonLink href={reply} className="w-full" external={false}>
        <Icon name="reply" size={16} /> Reply by email
      </ButtonLink>

      {canWrite && (
        <div className="grid grid-cols-1 gap-1.5 pt-2">
          {STATUS_BUTTONS.filter((b) => b.status !== status).map((b) => (
            <Button
              key={b.status}
              variant="ghost"
              size="sm"
              className="justify-start"
              disabled={pending}
              onClick={() =>
                run(() => setMessageStatus(id, b.status), {
                  success: `Marked as ${b.status === "new" ? "unread" : b.status}`,
                })
              }
            >
              <Icon name={b.icon} size={15} /> {b.label}
            </Button>
          ))}
        </div>
      )}

      {canDelete && (
        <div className="border-t border-(--border) pt-3">
          {confirming ? (
            <div className="space-y-2">
              <p className="text-xs text-(--foreground-muted)">
                Delete this message permanently?
              </p>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  className="flex-1 text-(--danger-text)"
                  disabled={pending}
                  onClick={() =>
                    run(() => deleteMessage(id), {
                      success: "Message deleted",
                      onDone: (r) => r.ok && router.replace("/admin/messages"),
                    })
                  }
                >
                  Delete
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setConfirming(false)}>
                  Cancel
                </Button>
              </div>
            </div>
          ) : (
            <Button
              variant="ghost"
              size="sm"
              className="w-full justify-start text-(--danger-text)"
              onClick={() => setConfirming(true)}
            >
              <Icon name="trash" size={15} /> Delete message
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

export function MessageNote({
  id,
  initial,
  canWrite,
}: {
  id: string;
  initial: string;
  canWrite: boolean;
}) {
  const { run, pending } = useRunAction();
  const [value, setValue] = useState(initial);
  const dirty = value.trim() !== initial.trim();

  return (
    <div className="space-y-3">
      <textarea
        value={value}
        onChange={(e) => setValue(e.target.value)}
        rows={5}
        maxLength={4000}
        disabled={!canWrite}
        placeholder={canWrite ? "Private notes, only visible to the team…" : "No notes"}
        className={`${inputClass} resize-y`}
        aria-label="Internal note"
      />
      {canWrite && (
        <Button
          size="sm"
          variant="secondary"
          disabled={pending || !dirty}
          onClick={() => run(() => saveMessageNote(id, value), { success: "Note saved" })}
        >
          Save note
        </Button>
      )}
    </div>
  );
}
