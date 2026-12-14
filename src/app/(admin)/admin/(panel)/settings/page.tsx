import { Icon } from "@/components/admin/icons";
import { DisconnectGoogle } from "@/components/admin/DisconnectGoogle";
import { Badge, PageHeader, Panel } from "@/components/admin/ui";
import { fmtDateTime } from "@/lib/admin/format";
import { requirePermission } from "@/lib/auth/dal";
import { getBookingSettings } from "@/lib/booking/settings";
import {
  getGoogleConnection,
  googleRedirectUri,
  isGoogleConfigured,
} from "@/lib/google/calendar";
import { siteUrl } from "@/lib/site-url";

export const metadata = { title: "Integrations" };

const FLASH: Record<string, { tone: "success" | "danger"; text: string }> = {
  connected: { tone: "success", text: "Google Calendar connected successfully." },
  denied: { tone: "danger", text: "Google access was declined. Nothing was changed." },
  invalid_state: { tone: "danger", text: "The sign-in attempt expired or was invalid. Please try again." },
  failed: { tone: "danger", text: "Google did not accept the connection. Check the server logs and OAuth credentials." },
  unconfigured: { tone: "danger", text: "GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET are not set." },
};

function Check({ ok, label, hint }: { ok: boolean; label: string; hint?: string }) {
  return (
    <li className="flex items-start gap-3 py-2.5">
      <span
        className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full"
        style={{
          background: ok ? "var(--success-bg)" : "color-mix(in srgb, var(--danger-text) 14%, transparent)",
          color: ok ? "var(--success-text)" : "var(--danger-text)",
        }}
      >
        <Icon name={ok ? "check" : "x"} size={12} />
      </span>
      <div>
        <p className="font-mono-x text-xs text-(--foreground)">{label}</p>
        {hint && !ok && <p className="text-xs text-(--foreground-subtle)">{hint}</p>}
      </div>
    </li>
  );
}

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ google?: string }>;
}) {
  await requirePermission("integrations:manage");
  const { google } = await searchParams;
  const [connection, settings] = await Promise.all([getGoogleConnection(), getBookingSettings()]);
  const configured = isGoogleConfigured();
  const flash = google ? FLASH[google] : undefined;
  const redirectUri = googleRedirectUri(siteUrl());

  return (
    <>
      <PageHeader
        eyebrow="System"
        title="Integrations"
        description="Connect the services that power bookings."
      />

      {flash && (
        <div
          role="status"
          className="mb-6 flex items-center gap-3 rounded-xl border px-4 py-3 text-sm"
          style={{
            borderColor: `color-mix(in srgb, ${flash.tone === "success" ? "var(--success-text)" : "var(--danger-text)"} 30%, transparent)`,
            background: flash.tone === "success" ? "var(--success-bg)" : "color-mix(in srgb, var(--danger-text) 10%, transparent)",
            color: flash.tone === "success" ? "var(--success-text)" : "var(--danger-text)",
          }}
        >
          <Icon name={flash.tone === "success" ? "check" : "alert"} size={16} />
          {flash.text}
        </div>
      )}

      <div className="space-y-6">
        <Panel
          title="Google Calendar & Meet"
          description="Creates a calendar event with a Google Meet link for every confirmed booking, and hides times you are busy."
          actions={
            connection ? <Badge tone="success" dot>Connected</Badge> : <Badge tone="warning" dot>Not connected</Badge>
          }
        >
          {connection ? (
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-sm text-(--foreground)">
                  Signed in as <span className="font-medium">{connection.email ?? "your Google account"}</span>
                </p>
                <p className="font-mono-x mt-1 text-[11px] text-(--foreground-subtle)">
                  Connected {fmtDateTime(connection.connectedAt, settings.timezone)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {/* Plain anchor on purpose: this is an OAuth redirect, not a page. */}
                {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
                <a
                  href="/api/admin/google/connect"
                  className="glass inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold text-(--foreground) transition-colors hover:border-(--border-hover)"
                >
                  <Icon name="refresh" size={15} /> Reconnect
                </a>
                <DisconnectGoogle />
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-4">
              <p className="max-w-lg text-sm text-(--foreground-muted)">
                Sign in with the Google account whose calendar should receive bookings. Google emails the invite and
                the Meet link to your guest.
              </p>
              {configured ? (
                // eslint-disable-next-line @next/next/no-html-link-for-pages
                <a href="/api/admin/google/connect" className="btn-gradient inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold">
                  <Icon name="link" size={16} /> Connect Google
                </a>
              ) : (
                <Badge tone="danger">Credentials missing</Badge>
              )}
            </div>
          )}
        </Panel>

        <Panel title="Setup checklist" description="One-time configuration for the Google connection">
          <ul className="divide-y divide-(--border)">
            <Check ok={configured} label="GOOGLE_CLIENT_ID + GOOGLE_CLIENT_SECRET" hint="Create an OAuth client (type: Web application) in Google Cloud Console and add both as environment variables." />
            <Check ok={Boolean(connection)} label="Account authorised" hint="Click “Connect Google” above." />
          </ul>
          <div className="mt-4 space-y-3 rounded-xl border border-(--border) bg-(--tag-default-bg) p-4 text-xs text-(--foreground-muted)">
            <p>
              In Google Cloud Console, enable the <span className="text-(--foreground)">Google Calendar API</span> and add
              these <span className="text-(--foreground)">Authorized redirect URIs</span> to your OAuth client:
            </p>
            <code className="font-mono-x block break-all rounded-lg bg-(--background-tertiary) px-3 py-2 text-(--foreground-secondary)">{redirectUri}</code>
            <code className="font-mono-x block break-all rounded-lg bg-(--background-tertiary) px-3 py-2 text-(--foreground-secondary)">http://localhost:3000/api/admin/google/callback</code>
            <p>
              Scopes requested: <span className="font-mono-x">calendar.events</span>,{" "}
              <span className="font-mono-x">calendar.freebusy</span>. The refresh token is stored encrypted in your database.
            </p>
          </div>
        </Panel>
      </div>
    </>
  );
}
