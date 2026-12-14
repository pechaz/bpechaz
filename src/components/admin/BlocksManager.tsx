"use client";

import { useState } from "react";

import {
  addAvailabilityBlock,
  deleteAvailabilityBlock,
} from "@/actions/admin/availability";
import { Button } from "@/components/atomic/atoms/Button";

import { Icon } from "./icons";
import { useRunAction } from "./toast";
import { EmptyState, Field, inputClass } from "./ui";

export type BlockRow = { id: string; label: string; reason: string | null };

export function BlocksManager({
  blocks,
  timezone,
  canEdit,
}: {
  blocks: BlockRow[];
  timezone: string;
  canEdit: boolean;
}) {
  const { run, pending } = useRunAction();
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [reason, setReason] = useState("");

  return (
    <div>
      {blocks.length === 0 ? (
        <EmptyState
          icon="calendar"
          title="No time off scheduled"
          description="Block holidays, travel or appointments so nobody can book over them."
        />
      ) : (
        <ul className="divide-y divide-(--border)">
          {blocks.map((b) => (
            <li key={b.id} className="flex items-center justify-between gap-3 px-5 py-3.5">
              <div className="min-w-0">
                <p className="font-mono-x text-sm text-(--foreground)">{b.label}</p>
                {b.reason && <p className="truncate text-xs text-(--foreground-muted)">{b.reason}</p>}
              </div>
              {canEdit && (
                <button
                  type="button"
                  disabled={pending}
                  aria-label="Delete time off"
                  onClick={() => run(() => deleteAvailabilityBlock(b.id), { success: "Time off removed" })}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-(--foreground-subtle) transition-colors hover:bg-(--hover-bg) hover:text-(--danger-text)"
                >
                  <Icon name="trash" size={16} />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      {canEdit && (
        <form
          className="grid gap-4 border-t border-(--border) p-5 sm:grid-cols-2"
          onSubmit={(e) => {
            e.preventDefault();
            run(() => addAvailabilityBlock({ start, end, reason }), {
              success: "Time off added",
              onDone: (r) => {
                if (r.ok) {
                  setStart("");
                  setEnd("");
                  setReason("");
                }
              },
            });
          }}
        >
          <Field label={`From (${timezone})`} htmlFor="blk-start">
            <input id="blk-start" type="datetime-local" required className={inputClass} value={start} onChange={(e) => setStart(e.target.value)} />
          </Field>
          <Field label={`Until (${timezone})`} htmlFor="blk-end">
            <input id="blk-end" type="datetime-local" required className={inputClass} value={end} onChange={(e) => setEnd(e.target.value)} />
          </Field>
          <Field label="Reason (optional)" htmlFor="blk-reason" className="sm:col-span-2">
            <input id="blk-reason" className={inputClass} maxLength={120} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Nowruz holidays" />
          </Field>
          <div className="sm:col-span-2">
            <Button type="submit" size="sm" variant="secondary" disabled={pending || !start || !end}>
              <Icon name="plus" size={15} /> Add time off
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
