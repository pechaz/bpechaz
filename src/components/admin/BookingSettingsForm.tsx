"use client";

import { useState } from "react";

import { saveBookingSettingsAction } from "@/actions/admin/availability";
import { Button } from "@/components/atomic/atoms/Button";
import type { BookingSettings } from "@/lib/booking/settings";

import { Toggle } from "./Toggle";
import { useRunAction } from "./toast";
import { Field, inputClass } from "./ui";

const DURATIONS = [15, 30, 45, 60, 90];

export function BookingSettingsForm({
  initial,
  timezones,
  canEdit,
}: {
  initial: BookingSettings;
  timezones: string[];
  canEdit: boolean;
}) {
  const { run, pending } = useRunAction();
  const [s, setS] = useState(initial);
  const [baseline, setBaseline] = useState(JSON.stringify(initial));
  const dirty = JSON.stringify(s) !== baseline;
  const set = <K extends keyof BookingSettings>(key: K, value: BookingSettings[K]) =>
    setS((prev) => ({ ...prev, [key]: value }));

  const toggleDuration = (d: number) => {
    const has = s.durations.includes(d);
    const durations = has ? s.durations.filter((x) => x !== d) : [...s.durations, d].sort((a, b) => a - b);
    if (durations.length === 0) return;
    setS((prev) => ({
      ...prev,
      durations,
      defaultDuration: durations.includes(prev.defaultDuration) ? prev.defaultDuration : durations[0],
    }));
  };

  const num = (key: "bufferMinutes" | "minNoticeHours" | "maxDaysAhead") => (
    e: React.ChangeEvent<HTMLInputElement>
  ) => set(key, Number(e.target.value) || 0);

  return (
    <form
      className="space-y-6 p-5"
      onSubmit={(e) => {
        e.preventDefault();
        run(() => saveBookingSettingsAction(s), {
          success: "Booking settings saved",
          onDone: (r) => r.ok && setBaseline(JSON.stringify(s)),
        });
      }}
    >
      <fieldset disabled={!canEdit || pending} className="space-y-6">
        <div className="flex items-center justify-between gap-4 rounded-xl border border-(--border) bg-(--tag-default-bg) p-4">
          <div>
            <p className="text-sm font-medium text-(--foreground)">Accept bookings</p>
            <p className="text-xs text-(--foreground-muted)">
              When off, the public booking page shows that scheduling is paused.
            </p>
          </div>
          <Toggle checked={s.enabled} onChange={(v) => set("enabled", v)} label="Accept bookings" />
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Meeting title" htmlFor="b-title">
            <input id="b-title" className={inputClass} value={s.title} maxLength={80} onChange={(e) => set("title", e.target.value)} />
          </Field>
          <Field label="Your timezone" htmlFor="b-tz" hint="Weekly hours are interpreted in this zone.">
            <select id="b-tz" className={inputClass} value={s.timezone} onChange={(e) => set("timezone", e.target.value)}>
              {timezones.map((tz) => (
                <option key={tz} value={tz}>
                  {tz}
                </option>
              ))}
            </select>
          </Field>
        </div>

        <Field label="Description" htmlFor="b-desc" hint="Shown to guests on the booking page.">
          <textarea id="b-desc" rows={3} maxLength={400} className={`${inputClass} resize-y`} value={s.description} onChange={(e) => set("description", e.target.value)} />
        </Field>

        <div>
          <p className="font-mono-x mb-2 text-[11px] font-medium uppercase tracking-[0.14em] text-(--foreground-subtle)">
            Meeting lengths
          </p>
          <div className="flex flex-wrap gap-2">
            {DURATIONS.map((d) => {
              const on = s.durations.includes(d);
              return (
                <button
                  key={d}
                  type="button"
                  aria-pressed={on}
                  onClick={() => toggleDuration(d)}
                  className={`font-mono-x rounded-xl border px-4 py-2 text-sm transition-colors ${
                    on
                      ? "border-transparent bg-(--accent-primary) text-(--accent-primary-foreground)"
                      : "border-(--border) bg-(--tag-default-bg) text-(--foreground-muted) hover:border-(--border-hover)"
                  }`}
                >
                  {d} min
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="Default length" htmlFor="b-default">
            <select id="b-default" className={inputClass} value={s.defaultDuration} onChange={(e) => set("defaultDuration", Number(e.target.value))}>
              {s.durations.map((d) => (
                <option key={d} value={d}>
                  {d} minutes
                </option>
              ))}
            </select>
          </Field>
          <Field label="Start times every" htmlFor="b-step">
            <select id="b-step" className={inputClass} value={s.slotStepMinutes} onChange={(e) => set("slotStepMinutes", Number(e.target.value))}>
              <option value={15}>15 minutes</option>
              <option value={30}>30 minutes</option>
              <option value={60}>60 minutes</option>
            </select>
          </Field>
          <Field label="Buffer between meetings" htmlFor="b-buffer" hint="Minutes kept free around each booking.">
            <input id="b-buffer" type="number" min={0} max={120} step={5} className={inputClass} value={s.bufferMinutes} onChange={num("bufferMinutes")} />
          </Field>
          <Field label="Minimum notice (hours)" htmlFor="b-notice">
            <input id="b-notice" type="number" min={0} max={336} className={inputClass} value={s.minNoticeHours} onChange={num("minNoticeHours")} />
          </Field>
          <Field label="Bookable up to (days ahead)" htmlFor="b-ahead">
            <input id="b-ahead" type="number" min={1} max={180} className={inputClass} value={s.maxDaysAhead} onChange={num("maxDaysAhead")} />
          </Field>
        </div>

        <div className="flex items-center justify-between gap-4 rounded-xl border border-(--border) bg-(--tag-default-bg) p-4">
          <div>
            <p className="text-sm font-medium text-(--foreground)">Confirm bookings automatically</p>
            <p className="text-xs text-(--foreground-muted)">
              Off: every booking waits as <em>pending</em> until you confirm it. The Meet invite is sent on confirmation.
            </p>
          </div>
          <Toggle checked={s.autoConfirm} onChange={(v) => set("autoConfirm", v)} label="Auto-confirm" />
        </div>
      </fieldset>

      {canEdit && (
        <div className="flex items-center justify-between gap-3 border-t border-(--border) pt-5">
          <p className="text-xs text-(--foreground-subtle)">
            {dirty ? "You have unsaved changes." : "All changes saved."}
          </p>
          <Button type="submit" size="sm" disabled={!dirty || pending}>
            {pending ? "Saving…" : "Save settings"}
          </Button>
        </div>
      )}
    </form>
  );
}
