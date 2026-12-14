import "server-only";

import type { Meeting } from "@/db/schema";
import { decryptSecret, encryptSecret } from "@/lib/crypto";
import type { BookingSettings } from "@/lib/booking/settings";
import {
  deleteSetting,
  getSetting,
  setSetting,
} from "@/lib/booking/settings";
import { siteUrl } from "@/lib/site-url";

/**
 * Minimal Google Calendar client built on `fetch` (no `googleapis` dependency).
 *
 * The owner connects their Google account once from the admin panel. We keep
 * the OAuth refresh token (encrypted at rest) and use it to:
 *  - read free/busy so booked slots respect the real calendar,
 *  - create events with a Google Meet link, inviting the guest,
 *  - delete events when a meeting is cancelled.
 * Google itself emails the invitation / cancellation to the guest.
 */

const AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN_URL = "https://oauth2.googleapis.com/token";
const REVOKE_URL = "https://oauth2.googleapis.com/revoke";
const API = "https://www.googleapis.com/calendar/v3";
const SETTING_KEY = "google";
const SECRET_PURPOSE = "google-refresh-token";

const SCOPES = [
  "openid",
  "email",
  "https://www.googleapis.com/auth/calendar.events",
  "https://www.googleapis.com/auth/calendar.freebusy",
];

type StoredConnection = {
  refreshToken: string; // encrypted
  email: string | null;
  connectedAt: string;
};

export type GoogleConnection = { email: string | null; connectedAt: Date };

function credentials() {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  return clientId && clientSecret ? { clientId, clientSecret } : null;
}

export function isGoogleConfigured(): boolean {
  return credentials() !== null;
}

export function googleRedirectUri(origin: string): string {
  return `${origin}/api/admin/google/callback`;
}

export function buildAuthUrl(redirectUri: string, state: string): string {
  const creds = credentials();
  if (!creds) throw new Error("Google OAuth credentials are not configured");
  const params = new URLSearchParams({
    client_id: creds.clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: SCOPES.join(" "),
    access_type: "offline",
    // Forces Google to return a refresh token even on re-connect.
    prompt: "consent",
    include_granted_scopes: "true",
    state,
  });
  return `${AUTH_URL}?${params}`;
}

function decodeJwtEmail(idToken?: string): string | null {
  if (!idToken) return null;
  try {
    const payload = JSON.parse(
      Buffer.from(idToken.split(".")[1], "base64url").toString("utf8")
    );
    return typeof payload.email === "string" ? payload.email : null;
  } catch {
    return null;
  }
}

export async function completeOAuth(code: string, redirectUri: string) {
  const creds = credentials();
  if (!creds) throw new Error("Google OAuth credentials are not configured");

  const res = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: creds.clientId,
      client_secret: creds.clientSecret,
      redirect_uri: redirectUri,
      grant_type: "authorization_code",
    }),
  });
  const data = await res.json();
  if (!res.ok || !data.refresh_token) {
    throw new Error(
      data.error_description ||
        data.error ||
        "Google did not return a refresh token"
    );
  }

  const stored: StoredConnection = {
    refreshToken: encryptSecret(data.refresh_token, SECRET_PURPOSE),
    email: decodeJwtEmail(data.id_token),
    connectedAt: new Date().toISOString(),
  };
  await setSetting(SETTING_KEY, stored);
  cachedToken = null;
}

export async function getGoogleConnection(): Promise<GoogleConnection | null> {
  const stored = await getSetting<StoredConnection>(SETTING_KEY);
  return stored
    ? { email: stored.email, connectedAt: new Date(stored.connectedAt) }
    : null;
}

export async function disconnectGoogle() {
  const stored = await getSetting<StoredConnection>(SETTING_KEY);
  if (stored) {
    try {
      const token = decryptSecret(stored.refreshToken, SECRET_PURPOSE);
      await fetch(REVOKE_URL, {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ token }),
      });
    } catch {
      // Revocation is best-effort; we drop the stored token regardless.
    }
  }
  await deleteSetting(SETTING_KEY);
  cachedToken = null;
}

let cachedToken: { token: string; expiresAt: number } | null = null;

async function getAccessToken(): Promise<string | null> {
  if (cachedToken && cachedToken.expiresAt > Date.now() + 30_000) {
    return cachedToken.token;
  }
  const creds = credentials();
  const stored = await getSetting<StoredConnection>(SETTING_KEY);
  if (!creds || !stored) return null;

  const res = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: creds.clientId,
      client_secret: creds.clientSecret,
      refresh_token: decryptSecret(stored.refreshToken, SECRET_PURPOSE),
      grant_type: "refresh_token",
    }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(
      `Google token refresh failed: ${data.error_description || data.error}`
    );
  }
  cachedToken = {
    token: data.access_token,
    expiresAt: Date.now() + (data.expires_in ?? 3600) * 1000,
  };
  return cachedToken.token;
}

async function calendarFetch(path: string, init?: RequestInit) {
  const token = await getAccessToken();
  if (!token) throw new Error("Google Calendar is not connected");
  const res = await fetch(`${API}${path}`, {
    ...init,
    headers: {
      authorization: `Bearer ${token}`,
      "content-type": "application/json",
      ...init?.headers,
    },
    cache: "no-store",
  });
  return res;
}

async function errorMessage(res: Response) {
  try {
    const body = await res.json();
    return body?.error?.message ?? `HTTP ${res.status}`;
  } catch {
    return `HTTP ${res.status}`;
  }
}

/** Busy intervals of the primary calendar. Empty when not connected. */
export async function getBusyIntervals(
  from: Date,
  to: Date
): Promise<{ start: Date; end: Date }[]> {
  if (!isGoogleConfigured()) return [];
  if (!(await getSetting(SETTING_KEY))) return [];

  try {
    const res = await calendarFetch("/freeBusy", {
      method: "POST",
      body: JSON.stringify({
        timeMin: from.toISOString(),
        timeMax: to.toISOString(),
        items: [{ id: "primary" }],
      }),
    });
    if (!res.ok) throw new Error(await errorMessage(res));
    const data = await res.json();
    const busy: { start: string; end: string }[] =
      data?.calendars?.primary?.busy ?? [];
    return busy.map((b) => ({ start: new Date(b.start), end: new Date(b.end) }));
  } catch (error) {
    // Availability must keep working if Google is down: fall back to DB-only.
    console.error("[google] freeBusy failed", error);
    return [];
  }
}

type EventMeeting = Pick<
  Meeting,
  | "id"
  | "name"
  | "email"
  | "topic"
  | "notes"
  | "startsAt"
  | "endsAt"
  | "publicToken"
  | "locale"
>;

function extractMeetLink(event: {
  hangoutLink?: string;
  conferenceData?: { entryPoints?: { entryPointType: string; uri: string }[] };
}): string | null {
  return (
    event.hangoutLink ??
    event.conferenceData?.entryPoints?.find((e) => e.entryPointType === "video")
      ?.uri ??
    null
  );
}

/** Creates the calendar event + Meet link and emails the guest the invite. */
export async function createMeetEvent(
  meeting: EventMeeting,
  settings: Pick<BookingSettings, "title" | "timezone">
): Promise<{ eventId: string; meetLink: string | null }> {
  const manageUrl = `${siteUrl()}/${meeting.locale}/book/manage/${meeting.publicToken}`;
  const description = [
    meeting.topic ? `Topic: ${meeting.topic}` : null,
    meeting.notes ? `Notes: ${meeting.notes}` : null,
    `Need to cancel? ${manageUrl}`,
  ]
    .filter(Boolean)
    .join("\n\n");

  const res = await calendarFetch(
    "/calendars/primary/events?conferenceDataVersion=1&sendUpdates=all",
    {
      method: "POST",
      body: JSON.stringify({
        summary: `${settings.title} — ${meeting.name}`,
        description,
        start: {
          dateTime: meeting.startsAt.toISOString(),
          timeZone: settings.timezone,
        },
        end: {
          dateTime: meeting.endsAt.toISOString(),
          timeZone: settings.timezone,
        },
        attendees: [{ email: meeting.email, displayName: meeting.name }],
        conferenceData: {
          createRequest: {
            requestId: meeting.id,
            conferenceSolutionKey: { type: "hangoutsMeet" },
          },
        },
        guestsCanModify: false,
        reminders: { useDefault: true },
      }),
    }
  );
  if (!res.ok) throw new Error(await errorMessage(res));
  const event = await res.json();

  let meetLink = extractMeetLink(event);
  // Conference creation can be asynchronous; give it one more look.
  if (!meetLink) {
    await new Promise((r) => setTimeout(r, 1200));
    meetLink = await fetchMeetLink(event.id);
  }
  return { eventId: event.id as string, meetLink };
}

export async function fetchMeetLink(eventId: string): Promise<string | null> {
  const res = await calendarFetch(
    `/calendars/primary/events/${encodeURIComponent(eventId)}?conferenceDataVersion=1`
  );
  if (!res.ok) throw new Error(await errorMessage(res));
  return extractMeetLink(await res.json());
}

/** Deletes the event (Google notifies the guest). 404/410 count as success. */
export async function deleteCalendarEvent(eventId: string) {
  const res = await calendarFetch(
    `/calendars/primary/events/${encodeURIComponent(eventId)}?sendUpdates=all`,
    { method: "DELETE" }
  );
  if (!res.ok && res.status !== 404 && res.status !== 410) {
    throw new Error(await errorMessage(res));
  }
}
