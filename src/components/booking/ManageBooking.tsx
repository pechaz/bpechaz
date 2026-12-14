"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";

import { cancelMeetingByToken } from "@/actions/booking";
import { Button, ButtonLink } from "@/components/atomic/atoms/Button";
import { Card } from "@/components/atomic/atoms/Card";

const STATUS_TONE: Record<string, string> = {
  pending: "bg-(--tag-secondary-bg) text-(--tag-secondary-text)",
  confirmed: "bg-(--success-bg) text-(--success-text)",
  completed: "bg-(--tag-default-bg) text-(--tag-default-text)",
  cancelled: "bg-(--danger-text)/10 text-(--danger-text)",
  no_show: "bg-(--tag-default-bg) text-(--tag-default-text)",
};

export function ManageBooking({
  token,
  status: initialStatus,
  startsAt,
  endsAt,
  timezone,
  durationMinutes,
  meetLink,
  cancelReason,
}: {
  token: string;
  status: string;
  startsAt: string;
  endsAt: string;
  timezone: string;
  durationMinutes: number;
  meetLink: string | null;
  cancelReason: string | null;
}) {
  const t = useTranslations("booking");
  const locale = useLocale();
  const intlLocale = locale === "fa" ? "fa-IR-u-ca-gregory" : "en-GB";

  const [status, setStatus] = useState(initialStatus);
  const [confirming, setConfirming] = useState(false);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [justCancelled, setJustCancelled] = useState(false);

  const start = new Date(startsAt);
  const end = new Date(endsAt);
  const isPast = end.getTime() <= Date.now();
  const active = status === "pending" || status === "confirmed";
  const cancellable = active && start.getTime() > Date.now();

  const dateFmt = new Intl.DateTimeFormat(intlLocale, {
    timeZone: timezone,
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  const timeFmt = new Intl.DateTimeFormat(intlLocale, {
    timeZone: timezone,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });

  const cancel = async () => {
    setBusy(true);
    setError(null);
    try {
      const result = await cancelMeetingByToken(token, reason || undefined);
      if (result.ok) {
        setStatus("cancelled");
        setJustCancelled(true);
        setConfirming(false);
      } else {
        const known = ["not_cancellable", "rate_limited", "not_found"];
        setError(t(`cancelErrors.${known.includes(result.error) ? result.error : "server_error"}`));
      }
    } catch {
      setError(t("cancelErrors.server_error"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card>
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="font-mono-x text-xs uppercase tracking-[0.16em] text-(--foreground-subtle)">
            {t("when")}
          </p>
          <p className="mt-1.5 text-lg font-semibold text-(--foreground)">{dateFmt.format(start)}</p>
          <p className="font-mono-x text-(--foreground-secondary)">
            {timeFmt.format(start)} – {timeFmt.format(end)}
          </p>
          <p className="font-mono-x mt-1 text-xs text-(--foreground-subtle)" dir="ltr">
            {timezone.replaceAll("_", " ")} · {t("minutes", { n: durationMinutes })}
          </p>
        </div>
        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${STATUS_TONE[status] ?? STATUS_TONE.completed}`}>
          {t(`status.${status}`)}
        </span>
      </div>

      {justCancelled && (
        <p className="mt-5 rounded-lg bg-(--success-bg) p-3 text-sm text-(--success-text)">
          {t("cancelledDone")}
        </p>
      )}
      {status === "cancelled" && !justCancelled && (
        <p className="mt-5 text-sm text-(--foreground-muted)">
          {t("cancelledNotice")}
          {cancelReason ? ` “${cancelReason}”` : ""}
        </p>
      )}
      {isPast && active && <p className="mt-5 text-sm text-(--foreground-muted)">{t("pastNotice")}</p>}

      {status === "confirmed" && meetLink && !isPast && (
        <a href={meetLink} target="_blank" rel="noopener noreferrer" className="btn-gradient mt-6 inline-flex items-center justify-center gap-2 rounded-xl px-6 py-3 text-[15px] font-semibold">
          {t("joinMeet")}
        </a>
      )}

      {cancellable && (
        <div className="mt-6 border-t border-(--border) pt-6">
          {confirming ? (
            <div className="space-y-3">
              <label htmlFor="cancel-reason" className="block text-sm font-medium text-(--foreground)">
                {t("cancelReason")}
              </label>
              <textarea
                id="cancel-reason"
                rows={3}
                maxLength={300}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder={t("cancelReasonPlaceholder")}
                className="block w-full rounded-xl border border-(--border) bg-(--tag-default-bg) px-4 py-3 text-(--foreground) placeholder:text-(--foreground-subtle) focus:border-(--accent-primary) focus:outline-none focus:ring-2 focus:ring-(--focus-ring)"
              />
              {error && <p role="alert" className="text-sm text-(--danger-text)">{error}</p>}
              <div className="flex flex-wrap gap-3">
                <Button variant="secondary" className="text-(--danger-text)" disabled={busy} onClick={cancel}>
                  {t("cancelConfirm")}
                </Button>
                <Button variant="ghost" onClick={() => setConfirming(false)} disabled={busy}>
                  {t("keepBooking")}
                </Button>
              </div>
            </div>
          ) : (
            <Button variant="ghost" className="text-(--danger-text)" onClick={() => setConfirming(true)}>
              {t("cancelBooking")}
            </Button>
          )}
        </div>
      )}

      {!active && (
        <ButtonLink href={`/${locale}/book`} className="mt-6">
          {t("bookNew")}
        </ButtonLink>
      )}
    </Card>
  );
}
