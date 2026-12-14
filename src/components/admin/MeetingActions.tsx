"use client";

import { useState } from "react";

import {
  cancelMeeting,
  confirmMeeting,
  retryCalendarSync,
  setMeetingOutcome,
} from "@/actions/admin/meetings";
import { Button } from "@/components/atomic/atoms/Button";
import type { MeetingStatus } from "@/db/schema";

import { Icon } from "./icons";
import { useRunAction } from "./toast";
import { inputClass } from "./ui";

export function MeetingActions({
  id,
  status,
  hasMeetLink,
  calendarConnected,
  ended,
}: {
  id: string;
  status: MeetingStatus;
  hasMeetLink: boolean;
  calendarConnected: boolean;
  ended: boolean;
}) {
  const { run, pending } = useRunAction();
  const [cancelling, setCancelling] = useState(false);
  const [reason, setReason] = useState("");

  const active = status === "pending" || status === "confirmed";

  return (
    <div className="space-y-2">
      {status === "pending" && (
        <Button
          className="w-full"
          disabled={pending}
          onClick={() => run(() => confirmMeeting(id))}
        >
          <Icon name="check" size={16} /> Confirm &amp; send invite
        </Button>
      )}

      {status === "confirmed" && !hasMeetLink && calendarConnected && (
        <Button
          variant="secondary"
          className="w-full"
          disabled={pending}
          onClick={() => run(() => retryCalendarSync(id))}
        >
          <Icon name="refresh" size={16} /> Create Meet link
        </Button>
      )}

      {active && ended && (
        <div className="grid grid-cols-2 gap-2">
          <Button
            size="sm"
            variant="secondary"
            disabled={pending}
            onClick={() =>
              run(() => setMeetingOutcome(id, "completed"), { success: "Marked as completed" })
            }
          >
            Completed
          </Button>
          <Button
            size="sm"
            variant="secondary"
            disabled={pending}
            onClick={() =>
              run(() => setMeetingOutcome(id, "no_show"), { success: "Marked as no-show" })
            }
          >
            No-show
          </Button>
        </div>
      )}

      {active &&
        (cancelling ? (
          <div className="space-y-2 rounded-xl border border-(--border) bg-(--tag-default-bg) p-3">
            <label className="font-mono-x block text-[11px] uppercase tracking-[0.14em] text-(--foreground-subtle)">
              Reason (optional)
            </label>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={3}
              maxLength={300}
              className={`${inputClass} resize-none`}
              placeholder="Shown on the guest's manage page"
            />
            <p className="text-xs text-(--foreground-subtle)">
              The Google Calendar event is deleted and the guest is notified.
            </p>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="secondary"
                className="flex-1 text-(--danger-text)"
                disabled={pending}
                onClick={() =>
                  run(() => cancelMeeting(id, reason), {
                    success: "Meeting cancelled",
                    onDone: (r) => r.ok && setCancelling(false),
                  })
                }
              >
                Cancel meeting
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setCancelling(false)}>
                Keep
              </Button>
            </div>
          </div>
        ) : (
          <Button
            variant="ghost"
            size="sm"
            className="w-full justify-start text-(--danger-text)"
            onClick={() => setCancelling(true)}
          >
            <Icon name="x" size={15} /> {status === "pending" ? "Decline request" : "Cancel meeting"}
          </Button>
        ))}

      {!active && (
        <p className="text-sm text-(--foreground-muted)">
          This meeting is {status.replace("_", "-")}. No further actions.
        </p>
      )}
    </div>
  );
}
