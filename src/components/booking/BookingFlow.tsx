"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { useLocale, useTranslations } from "next-intl";

import {
  bookMeeting,
  type BookingConfirmation,
} from "@/actions/booking";
import { Button } from "@/components/atomic/atoms/Button";
import {
  weekdayOfYmd,
  wallTime,
  ymdKey,
  ymdOf,
  zonedToUtc,
} from "@/lib/time";

export type PublicBookingSettings = {
  title: string;
  description: string;
  durations: number[];
  defaultDuration: number;
  maxDaysAhead: number;
};

type Result = { slots?: string[]; error?: boolean };
type ConfirmationState = BookingConfirmation & { email: string };

const noopSubscribe = () => () => {};

const inputClass = (hasError: boolean) =>
  `mt-1.5 block w-full rounded-xl border bg-(--tag-default-bg) px-4 py-3 text-(--foreground) transition-colors placeholder:text-(--foreground-subtle) focus:outline-none focus:ring-2 ${
    hasError
      ? "border-(--danger-text) focus:border-(--danger-text) focus:ring-(--danger-text)"
      : "border-(--border) focus:border-(--accent-primary) focus:ring-(--focus-ring)"
  }`;

function Chevron({ dir }: { dir: "left" | "right" }) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="rtl:rotate-180"
      aria-hidden
    >
      <path d={dir === "left" ? "m15 18-6-6 6-6" : "m9 18 6-6-6-6"} />
    </svg>
  );
}

function MeetIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="m16 13 5.223 3.482a.5.5 0 0 0 .777-.416V7.87a.5.5 0 0 0-.752-.432L16 10.5" />
      <rect x="2" y="6" width="14" height="12" rx="2" />
    </svg>
  );
}

export function BookingFlow(props: { settings: PublicBookingSettings }) {
  // Everything below depends on the visitor's clock and timezone, so it only
  // renders on the client (avoids hydration mismatches).
  const mounted = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false
  );
  return mounted ? <Booker {...props} /> : <BookerSkeleton />;
}

function BookerSkeleton() {
  return (
    <div className="glass h-130 animate-pulse rounded-3xl" aria-busy="true" />
  );
}

function Booker({ settings }: { settings: PublicBookingSettings }) {
  const t = useTranslations("booking");
  const locale = useLocale();
  const isFa = locale === "fa";
  const intlLocale = isFa ? "fa-IR-u-ca-gregory" : "en-GB";

  const [duration, setDuration] = useState(settings.defaultDuration);
  const [tz, setTz] = useState(
    () => Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"
  );
  const [month, setMonth] = useState(() => {
    const w = wallTime(new Date(), tz);
    return { year: w.year, month: w.month };
  });
  const [pickedDay, setPickedDay] = useState<string | null>(null);
  const [slot, setSlot] = useState<string | null>(null);
  const [results, setResults] = useState<Record<string, Result>>({});
  const [reload, setReload] = useState(0);
  const [confirmation, setConfirmation] = useState<ConfirmationState | null>(null);

  const timezones = useMemo(() => {
    const all = Intl.supportedValuesOf("timeZone");
    return all.includes(tz) ? all : [tz, ...all];
  }, [tz]);

  /* ------------------------------ Availability ----------------------------- */

  const key = `${duration}|${tz}|${month.year}-${month.month}|${reload}`;
  const current = results[key];

  useEffect(() => {
    if (results[key]) return;
    const controller = new AbortController();
    const from = zonedToUtc(month.year, month.month, 1, 0, 0, tz);
    const next =
      month.month === 12
        ? { year: month.year + 1, month: 1 }
        : { year: month.year, month: month.month + 1 };
    const to = zonedToUtc(next.year, next.month, 1, 0, 0, tz);
    const params = new URLSearchParams({
      from: from.toISOString(),
      to: to.toISOString(),
      duration: String(duration),
    });

    fetch(`/api/book/slots?${params}`, { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error("http"))))
      .then((data: { slots: string[] }) =>
        setResults((prev) => ({ ...prev, [key]: { slots: data.slots } }))
      )
      .catch((error: Error) => {
        if (error.name !== "AbortError") {
          setResults((prev) => ({ ...prev, [key]: { error: true } }));
        }
      });
    return () => controller.abort();
  }, [key, results, month, tz, duration]);

  const slotsByDay = useMemo(() => {
    const map = new Map<string, string[]>();
    for (const iso of current?.slots ?? []) {
      const dayKey = ymdKey(ymdOf(new Date(iso), tz));
      const list = map.get(dayKey) ?? [];
      list.push(iso);
      map.set(dayKey, list);
    }
    return map;
  }, [current, tz]);

  const firstAvailable = useMemo(
    () => [...slotsByDay.keys()].sort()[0] ?? null,
    [slotsByDay]
  );
  const selectedDay =
    pickedDay && slotsByDay.has(pickedDay) ? pickedDay : firstAvailable;
  const daySlots = selectedDay ? (slotsByDay.get(selectedDay) ?? []) : [];

  /* -------------------------------- Formatting ------------------------------ */

  const timeFmt = useMemo(
    () =>
      new Intl.DateTimeFormat(intlLocale, {
        timeZone: tz,
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23",
      }),
    [intlLocale, tz]
  );
  const longDateFmt = useMemo(
    () =>
      new Intl.DateTimeFormat(intlLocale, {
        timeZone: tz,
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      }),
    [intlLocale, tz]
  );
  const monthLabel = new Intl.DateTimeFormat(intlLocale, {
    timeZone: "UTC",
    month: "long",
    year: "numeric",
  }).format(new Date(Date.UTC(month.year, month.month - 1, 1)));
  const numFmt = new Intl.NumberFormat(isFa ? "fa-IR" : "en-GB");

  const weekStart = isFa ? 6 : 1;
  const weekdayLabels = Array.from({ length: 7 }, (_, i) => {
    const wd = (weekStart + i) % 7;
    return new Intl.DateTimeFormat(intlLocale, {
      timeZone: "UTC",
      weekday: "short",
    }).format(new Date(Date.UTC(2024, 0, 7 + wd)));
  });

  /* --------------------------------- Calendar ------------------------------- */

  const todayYmd = ymdOf(new Date(), tz);
  const todayKey = ymdKey(todayYmd);
  const lastBookable = ymdOf(
    new Date(Date.now() + settings.maxDaysAhead * 86_400_000),
    tz
  );
  const monthIndex = month.year * 12 + month.month;
  const canGoPrev = monthIndex > todayYmd.year * 12 + todayYmd.month;
  const canGoNext = monthIndex < lastBookable.year * 12 + lastBookable.month;

  const daysInMonth = new Date(Date.UTC(month.year, month.month, 0)).getUTCDate();
  const offset =
    (weekdayOfYmd({ year: month.year, month: month.month, day: 1 }) - weekStart + 7) % 7;
  const cells: (number | null)[] = [
    ...Array<null>(offset).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  const shiftMonth = (delta: number) => {
    setMonth((m) => {
      const idx = m.year * 12 + (m.month - 1) + delta;
      return { year: Math.floor(idx / 12), month: (idx % 12) + 1 };
    });
    setPickedDay(null);
  };

  /* ---------------------------------- Render -------------------------------- */

  if (confirmation) {
    return (
      <Confirmation
        data={confirmation}
        tz={tz}
        settings={settings}
        locale={locale}
        onReset={() => {
          setConfirmation(null);
          setSlot(null);
          setReload((n) => n + 1);
        }}
      />
    );
  }

  const selectedDate = slot ? new Date(slot) : null;

  return (
    <div className="glass overflow-hidden rounded-3xl shadow-(--shadow-md)">
      <div className="grid lg:grid-cols-[300px_minmax(0,1fr)]">
        {/* Host + options */}
        <aside className="border-b border-(--border) p-6 sm:p-8 lg:border-b-0 lg:border-e">
          <div className="flex items-center gap-3">
            <span
              className="font-display flex h-12 w-12 items-center justify-center rounded-2xl text-base font-bold text-white shadow-[0_8px_22px_-6px_rgba(124,79,240,0.8)]"
              style={{ background: "var(--grad-btn)" }}
              dir="ltr"
            >
              BP
            </span>
            <p className="font-display text-sm font-medium text-(--foreground-muted)">
              {t("host")}
            </p>
          </div>

          <h2 className="font-display mt-5 text-2xl font-semibold tracking-tight text-(--foreground)">
            {settings.title}
          </h2>
          {settings.description && (
            <p className="mt-2 text-sm leading-relaxed text-(--foreground-muted)">
              {settings.description}
            </p>
          )}

          <ul className="mt-5 space-y-2.5 text-sm text-(--foreground-secondary)">
            <li className="flex items-center gap-2.5">
              <span className="text-(--accent-primary)"><MeetIcon /></span>
              {t("videoCall")}
            </li>
          </ul>

          {settings.durations.length > 1 && (
            <div className="mt-7">
              <p className="font-mono-x mb-2 text-[11px] font-medium uppercase tracking-[0.16em] text-(--foreground-subtle)">
                {t("duration")}
              </p>
              <div className="flex flex-wrap gap-2">
                {settings.durations.map((d) => (
                  <button
                    key={d}
                    type="button"
                    aria-pressed={d === duration}
                    disabled={!!slot}
                    onClick={() => {
                      setDuration(d);
                      setPickedDay(null);
                    }}
                    className={`rounded-xl border px-3.5 py-2 text-sm font-medium transition-colors disabled:opacity-60 ${
                      d === duration
                        ? "border-transparent bg-(--accent-primary) text-(--accent-primary-foreground)"
                        : "border-(--border) bg-(--tag-default-bg) text-(--foreground-muted) hover:border-(--border-hover) hover:text-(--foreground)"
                    }`}
                  >
                    {t("minutes", { n: numFmt.format(d) })}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="mt-7">
            <label
              htmlFor="tz"
              className="font-mono-x mb-2 block text-[11px] font-medium uppercase tracking-[0.16em] text-(--foreground-subtle)"
            >
              {t("timezone")}
            </label>
            <select
              id="tz"
              value={tz}
              disabled={!!slot}
              onChange={(e) => {
                setTz(e.target.value);
                setPickedDay(null);
              }}
              dir="ltr"
              className="block w-full rounded-xl border border-(--border) bg-(--tag-default-bg) px-3 py-2.5 text-sm text-(--foreground) focus:border-(--accent-primary) focus:outline-none focus:ring-2 focus:ring-(--focus-ring) disabled:opacity-60"
            >
              {timezones.map((z) => (
                <option key={z} value={z}>
                  {z.replaceAll("_", " ")}
                </option>
              ))}
            </select>
          </div>
        </aside>

        {/* Picker or details */}
        <div className="p-6 sm:p-8">
          {slot && selectedDate ? (
            <DetailsForm
              slot={slot}
              duration={duration}
              tz={tz}
              locale={locale}
              summary={`${longDateFmt.format(selectedDate)} · ${timeFmt.format(selectedDate)} – ${timeFmt.format(new Date(selectedDate.getTime() + duration * 60_000))}`}
              onBack={() => setSlot(null)}
              onTaken={() => {
                setSlot(null);
                setReload((n) => n + 1);
              }}
              onDone={setConfirmation}
            />
          ) : (
            <div className="grid gap-8 md:grid-cols-[minmax(0,1fr)_200px]">
              <div>
                <div className="mb-5 flex items-center justify-between">
                  <h3 className="font-display text-lg font-semibold text-(--foreground)">
                    {t("selectDate")}
                  </h3>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => shiftMonth(-1)}
                      disabled={!canGoPrev}
                      aria-label={t("prevMonth")}
                      className="flex h-9 w-9 items-center justify-center rounded-lg text-(--foreground-muted) transition-colors hover:bg-(--hover-bg) hover:text-(--foreground) disabled:opacity-30 disabled:hover:bg-transparent"
                    >
                      <Chevron dir="left" />
                    </button>
                    <span className="font-display min-w-36 text-center text-sm font-medium text-(--foreground)" aria-live="polite">
                      {monthLabel}
                    </span>
                    <button
                      type="button"
                      onClick={() => shiftMonth(1)}
                      disabled={!canGoNext}
                      aria-label={t("nextMonth")}
                      className="flex h-9 w-9 items-center justify-center rounded-lg text-(--foreground-muted) transition-colors hover:bg-(--hover-bg) hover:text-(--foreground) disabled:opacity-30 disabled:hover:bg-transparent"
                    >
                      <Chevron dir="right" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-7 gap-1.5 text-center">
                  {weekdayLabels.map((label, i) => (
                    <span
                      key={i}
                      className="font-mono-x pb-2 text-[11px] font-medium uppercase tracking-wider text-(--foreground-subtle)"
                    >
                      {label}
                    </span>
                  ))}
                  {cells.map((day, i) => {
                    if (day === null) return <span key={`e${i}`} />;
                    const dayKey = ymdKey({ ...month, day });
                    const available = slotsByDay.has(dayKey);
                    const selected = dayKey === selectedDay;
                    const isToday = dayKey === todayKey;
                    return (
                      <button
                        key={dayKey}
                        type="button"
                        disabled={!available}
                        aria-pressed={selected}
                        aria-label={longDateFmt.format(
                          zonedToUtc(month.year, month.month, day, 12, 0, tz)
                        )}
                        onClick={() => setPickedDay(dayKey)}
                        className={`relative aspect-square rounded-xl text-sm font-medium transition-all ${
                          selected
                            ? "text-white shadow-[0_8px_22px_-8px_rgba(124,79,240,0.9)]"
                            : available
                              ? "bg-(--accent-primary-muted) text-(--accent-primary) hover:-translate-y-0.5 hover:bg-(--active-bg)"
                              : "text-(--foreground-subtle) opacity-50"
                        } ${!current && !selected ? "animate-pulse" : ""}`}
                        style={selected ? { background: "var(--grad-btn)" } : undefined}
                      >
                        {numFmt.format(day)}
                        {isToday && (
                          <span
                            className="absolute bottom-1.5 start-1/2 h-1 w-1 -translate-x-1/2 rounded-full rtl:translate-x-1/2"
                            style={{ background: selected ? "#fff" : "var(--accent-primary)" }}
                          />
                        )}
                      </button>
                    );
                  })}
                </div>

                <div className="mt-4 min-h-6 text-sm text-(--foreground-muted)" aria-live="polite">
                  {!current && t("loading")}
                  {current?.error && (
                    <span className="text-(--danger-text)">
                      {t("loadError")}{" "}
                      <button
                        type="button"
                        className="font-medium underline"
                        onClick={() => setReload((n) => n + 1)}
                      >
                        {t("retry")}
                      </button>
                    </span>
                  )}
                  {current?.slots && current.slots.length === 0 && t("noTimesMonth")}
                </div>
              </div>

              {/* Times */}
              <div>
                <h3 className="font-display mb-1 text-lg font-semibold text-(--foreground)">
                  {t("selectTime")}
                </h3>
                <p className="mb-4 min-h-5 text-xs text-(--foreground-subtle)">
                  {selectedDay
                    ? longDateFmt.format(zonedToUtc(
                        Number(selectedDay.slice(0, 4)),
                        Number(selectedDay.slice(5, 7)),
                        Number(selectedDay.slice(8, 10)),
                        12,
                        0,
                        tz
                      ))
                    : t("pickDayHint")}
                </p>
                <ul className="grid max-h-90 grid-cols-2 gap-2 overflow-y-auto pe-1 md:grid-cols-1">
                  {daySlots.map((iso) => (
                    <li key={iso}>
                      <button
                        type="button"
                        onClick={() => setSlot(iso)}
                        className="font-mono-x w-full rounded-xl border border-(--border) bg-(--tag-default-bg) px-3 py-2.5 text-sm font-medium text-(--foreground) transition-all hover:-translate-y-0.5 hover:border-(--accent-primary) hover:text-(--accent-primary)"
                      >
                        {timeFmt.format(new Date(iso))}
                      </button>
                    </li>
                  ))}
                </ul>
                {selectedDay && daySlots.length === 0 && (
                  <p className="text-sm text-(--foreground-muted)">{t("noTimesDay")}</p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */

function DetailsForm({
  slot,
  duration,
  tz,
  locale,
  summary,
  onBack,
  onTaken,
  onDone,
}: {
  slot: string;
  duration: number;
  tz: string;
  locale: string;
  summary: string;
  onBack: () => void;
  onTaken: () => void;
  onDone: (data: ConfirmationState) => void;
}) {
  const t = useTranslations("booking");
  const [form, setForm] = useState({ name: "", email: "", topic: "", notes: "", website: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const change = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
    if (errors[e.target.name]) setErrors((p) => ({ ...p, [e.target.name]: "" }));
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const next: Record<string, string> = {};
    if (!form.name.trim()) next.name = t("nameRequired");
    if (!form.email.trim()) next.email = t("emailRequired");
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) next.email = t("emailInvalid");
    setErrors(next);
    if (Object.keys(next).length) return;

    setSubmitting(true);
    setServerError(null);
    try {
      const result = await bookMeeting({
        start: slot,
        duration,
        name: form.name,
        email: form.email,
        topic: form.topic || undefined,
        notes: form.notes || undefined,
        timezone: tz,
        locale: locale === "fa" ? "fa" : "en",
        website: form.website,
      });
      if (result.ok && result.data) {
        onDone({ ...result.data, email: form.email.trim() });
        return;
      }
      const code = result.ok ? "server_error" : result.error;
      if (code === "slot_unavailable") {
        setServerError(t("errors.slot_unavailable"));
        setTimeout(onTaken, 1800);
        return;
      }
      const known = ["rate_limited", "too_many_bookings", "booking_disabled", "invalid"];
      setServerError(t(`errors.${known.includes(code) ? code : "server_error"}`));
    } catch {
      setServerError(t("errors.server_error"));
    } finally {
      setSubmitting(false);
    }
  };

  const required = <span className="text-(--danger-text)">{t("required")}</span>;

  return (
    <form onSubmit={submit} noValidate className="max-w-xl space-y-5">
      <div className="flex items-start justify-between gap-4 rounded-2xl border border-(--border) bg-(--accent-primary-muted) p-4">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 text-(--accent-primary)"><MeetIcon /></span>
          <div>
            <p className="text-sm font-semibold text-(--foreground)">{summary}</p>
            <p className="font-mono-x mt-1 text-xs text-(--foreground-muted)" dir="ltr">
              {tz.replaceAll("_", " ")}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onBack}
          className="shrink-0 text-sm font-medium text-(--accent-primary) hover:underline"
        >
          {t("change")}
        </button>
      </div>

      <h3 className="font-display text-lg font-semibold text-(--foreground)">{t("details")}</h3>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="bk-name" className="block text-sm font-medium text-(--foreground)">
            {t("name")} {required}
          </label>
          <input id="bk-name" name="name" autoComplete="name" value={form.name} onChange={change} className={inputClass(!!errors.name)} aria-invalid={!!errors.name} />
          {errors.name && <p className="mt-1 text-sm text-(--danger-text)">{errors.name}</p>}
        </div>
        <div>
          <label htmlFor="bk-email" className="block text-sm font-medium text-(--foreground)">
            {t("email")} {required}
          </label>
          <input id="bk-email" name="email" type="email" autoComplete="email" value={form.email} onChange={change} className={inputClass(!!errors.email)} aria-invalid={!!errors.email} dir="ltr" />
          {errors.email && <p className="mt-1 text-sm text-(--danger-text)">{errors.email}</p>}
        </div>
      </div>

      <div>
        <label htmlFor="bk-topic" className="block text-sm font-medium text-(--foreground)">
          {t("topic")} <span className="text-xs font-normal text-(--foreground-subtle)">({t("optional")})</span>
        </label>
        <input id="bk-topic" name="topic" maxLength={200} value={form.topic} onChange={change} placeholder={t("topicPlaceholder")} className={inputClass(false)} />
      </div>

      <div>
        <label htmlFor="bk-notes" className="block text-sm font-medium text-(--foreground)">
          {t("notes")} <span className="text-xs font-normal text-(--foreground-subtle)">({t("optional")})</span>
        </label>
        <textarea id="bk-notes" name="notes" rows={4} maxLength={2000} value={form.notes} onChange={change} placeholder={t("notesPlaceholder")} className={inputClass(false)} />
      </div>

      <div aria-hidden className="sr-only">
        <label htmlFor="bk-website">Website</label>
        <input id="bk-website" name="website" tabIndex={-1} autoComplete="off" value={form.website} onChange={change} />
      </div>

      {serverError && (
        <p role="alert" className="rounded-lg bg-(--danger-text)/10 p-3 text-sm text-(--danger-text)">
          {serverError}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={submitting}>
          {submitting ? t("confirming") : t("confirm")}
        </Button>
        <Button type="button" variant="ghost" onClick={onBack} disabled={submitting}>
          {t("back")}
        </Button>
      </div>
    </form>
  );
}

/* -------------------------------------------------------------------------- */

function googleCalendarUrl(data: BookingConfirmation, title: string, manageUrl: string) {
  const fmt = (iso: string) => iso.replace(/[-:]|\.\d{3}/g, "");
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: title,
    dates: `${fmt(data.startsAt)}/${fmt(data.endsAt)}`,
    details: [data.meetLink ? `Google Meet: ${data.meetLink}` : "", `Manage: ${manageUrl}`]
      .filter(Boolean)
      .join("\n"),
    ...(data.meetLink ? { location: data.meetLink } : {}),
  });
  return `https://calendar.google.com/calendar/render?${params}`;
}

function Confirmation({
  data,
  tz,
  settings,
  locale,
  onReset,
}: {
  data: ConfirmationState;
  tz: string;
  settings: PublicBookingSettings;
  locale: string;
  onReset: () => void;
}) {
  const t = useTranslations("booking");
  const intlLocale = locale === "fa" ? "fa-IR-u-ca-gregory" : "en-GB";
  const start = new Date(data.startsAt);
  const end = new Date(data.endsAt);
  const date = new Intl.DateTimeFormat(intlLocale, { timeZone: tz, weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(start);
  const time = new Intl.DateTimeFormat(intlLocale, { timeZone: tz, hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
  const manageUrl = `${window.location.origin}/${locale}/book/manage/${data.token}`;
  const confirmed = data.status === "confirmed";

  return (
    <div className="glass animate-fade-up mx-auto max-w-xl rounded-3xl p-8 text-center shadow-(--shadow-md) sm:p-10">
      <span
        className="mx-auto flex h-16 w-16 items-center justify-center rounded-full text-white shadow-[0_12px_32px_-8px_rgba(52,211,153,0.7)]"
        style={{ background: confirmed ? "linear-gradient(135deg,#34d399,#22d3ee)" : "linear-gradient(135deg,#fbbf24,#fb923c)" }}
      >
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          {confirmed ? <path d="M20 6 9 17l-5-5" /> : <><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" /></>}
        </svg>
      </span>
      <h2 className="font-display mt-6 text-2xl font-semibold tracking-tight text-(--foreground)">
        {confirmed ? t("confirmedTitle") : t("pendingTitle")}
      </h2>
      <p className="mt-2 text-sm text-(--foreground-muted)">
        {confirmed
          ? t(data.meetLink ? "confirmedText" : "confirmedNoLink", { email: data.email })
          : t("pendingText", { email: data.email })}
      </p>

      <div className="mt-6 rounded-2xl border border-(--border) bg-(--tag-default-bg) p-5 text-start">
        <p className="font-mono-x text-[11px] uppercase tracking-[0.16em] text-(--foreground-subtle)">{t("when")}</p>
        <p className="mt-1.5 font-semibold text-(--foreground)">{date}</p>
        <p className="font-mono-x text-sm text-(--foreground-secondary)">
          {time.format(start)} – {time.format(end)} · <span dir="ltr">{tz.replaceAll("_", " ")}</span>
        </p>
        <p className="mt-3 text-sm text-(--foreground-muted)">{settings.title}</p>
      </div>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
        {data.meetLink && (
          <a href={data.meetLink} target="_blank" rel="noopener noreferrer" className="btn-gradient inline-flex items-center justify-center gap-2 rounded-xl px-6 py-3 text-[15px] font-semibold">
            <MeetIcon /> {t("joinMeet")}
          </a>
        )}
        {confirmed && (
          <a href={googleCalendarUrl(data, settings.title, manageUrl)} target="_blank" rel="noopener noreferrer" className="glass inline-flex items-center justify-center rounded-xl px-6 py-3 text-[15px] font-semibold text-(--foreground) transition-colors hover:border-(--border-hover)">
            {t("addToCalendar")}
          </a>
        )}
      </div>

      <p className="mt-6 text-sm">
        <a href={manageUrl} className="text-(--accent-primary) hover:underline">{t("manage")}</a>
      </p>
      <button type="button" onClick={onReset} className="mt-3 text-sm text-(--foreground-muted) hover:text-(--foreground)">
        {t("bookAnother")}
      </button>
    </div>
  );
}
