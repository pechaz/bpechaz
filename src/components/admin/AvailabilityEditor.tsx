"use client";

import { useState } from "react";

import { saveWeeklyHours } from "@/actions/admin/availability";
import { Button } from "@/components/atomic/atoms/Button";
import { WEEKDAYS } from "@/lib/admin/format";

import { Icon } from "./icons";
import { Toggle } from "./Toggle";
import { useRunAction } from "./toast";

export type DayRanges = Record<number, { start: string; end: string }[]>;

const ORDER = [1, 2, 3, 4, 5, 6, 0];
const DEFAULT_RANGE = { start: "09:00", end: "17:00" };

const timeClass =
  "rounded-lg border border-(--border) bg-(--tag-default-bg) px-2.5 py-1.5 font-mono-x text-sm text-(--foreground) focus:border-(--accent-primary) focus:outline-none focus:ring-2 focus:ring-(--focus-ring)/40";

export function AvailabilityEditor({
  initial,
  canEdit,
}: {
  initial: DayRanges;
  canEdit: boolean;
}) {
  const { run, pending } = useRunAction();
  const [days, setDays] = useState<DayRanges>(initial);
  const [baseline, setBaseline] = useState(JSON.stringify(initial));
  const dirty = JSON.stringify(days) !== baseline;

  const update = (weekday: number, ranges: DayRanges[number]) =>
    setDays((prev) => ({ ...prev, [weekday]: ranges }));

  const save = () => {
    const payload = ORDER.flatMap((weekday) =>
      (days[weekday] ?? []).map((r) => ({ weekday, ...r }))
    );
    run(() => saveWeeklyHours(payload), {
      success: "Weekly hours saved",
      onDone: (r) => r.ok && setBaseline(JSON.stringify(days)),
    });
  };

  return (
    <div>
      <ul className="divide-y divide-(--border)">
        {ORDER.map((weekday) => {
          const ranges = days[weekday] ?? [];
          const enabled = ranges.length > 0;
          return (
            <li
              key={weekday}
              className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-start"
            >
              <div className="flex w-44 shrink-0 items-center gap-3 sm:pt-1.5">
                <Toggle
                  checked={enabled}
                  disabled={!canEdit}
                  label={`${WEEKDAYS[weekday]} available`}
                  onChange={(on) => update(weekday, on ? [{ ...DEFAULT_RANGE }] : [])}
                />
                <span
                  className={`text-sm font-medium ${enabled ? "text-(--foreground)" : "text-(--foreground-subtle)"}`}
                >
                  {WEEKDAYS[weekday]}
                </span>
              </div>

              <div className="min-w-0 flex-1 space-y-2">
                {!enabled && (
                  <p className="text-sm text-(--foreground-subtle) sm:pt-1.5">Unavailable</p>
                )}
                {ranges.map((range, i) => (
                  <div key={i} className="flex flex-wrap items-center gap-2" dir="ltr">
                    <input
                      type="time"
                      step={900}
                      value={range.start}
                      disabled={!canEdit}
                      aria-label={`${WEEKDAYS[weekday]} start ${i + 1}`}
                      onChange={(e) =>
                        update(weekday, ranges.map((r, j) => (j === i ? { ...r, start: e.target.value } : r)))
                      }
                      className={timeClass}
                    />
                    <span className="text-(--foreground-subtle)">–</span>
                    <input
                      type="time"
                      step={900}
                      value={range.end}
                      disabled={!canEdit}
                      aria-label={`${WEEKDAYS[weekday]} end ${i + 1}`}
                      onChange={(e) =>
                        update(weekday, ranges.map((r, j) => (j === i ? { ...r, end: e.target.value } : r)))
                      }
                      className={timeClass}
                    />
                    {canEdit && (
                      <button
                        type="button"
                        aria-label="Remove time range"
                        onClick={() => update(weekday, ranges.filter((_, j) => j !== i))}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-(--foreground-subtle) transition-colors hover:bg-(--hover-bg) hover:text-(--danger-text)"
                      >
                        <Icon name="x" size={15} />
                      </button>
                    )}
                  </div>
                ))}
              </div>

              {canEdit && enabled && (
                <div className="flex shrink-0 items-center gap-1 sm:pt-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      const last = ranges[ranges.length - 1];
                      update(weekday, [
                        ...ranges,
                        { start: last?.end ?? "09:00", end: "18:00" },
                      ]);
                    }}
                    className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-(--accent-primary) transition-colors hover:bg-(--hover-bg)"
                  >
                    <Icon name="plus" size={14} /> Add range
                  </button>
                  <button
                    type="button"
                    title="Apply these hours to every other weekday that is on"
                    onClick={() =>
                      setDays((prev) => {
                        const next = { ...prev };
                        for (const d of ORDER) {
                          if (d !== weekday && (prev[d]?.length ?? 0) > 0) {
                            next[d] = ranges.map((r) => ({ ...r }));
                          }
                        }
                        return next;
                      })
                    }
                    className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-(--foreground-muted) transition-colors hover:bg-(--hover-bg) hover:text-(--foreground)"
                  >
                    Copy to all
                  </button>
                </div>
              )}
            </li>
          );
        })}
      </ul>

      {canEdit && (
        <div className="flex items-center justify-between gap-3 border-t border-(--border) px-5 py-4">
          <p className="text-xs text-(--foreground-subtle)">
            {dirty ? "You have unsaved changes." : "All changes saved."}
          </p>
          <Button size="sm" disabled={!dirty || pending} onClick={save}>
            {pending ? "Saving…" : "Save weekly hours"}
          </Button>
        </div>
      )}
    </div>
  );
}
