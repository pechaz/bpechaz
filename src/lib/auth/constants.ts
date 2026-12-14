/** Safe to import from the proxy (no Node-only deps). */
export const SESSION_COOKIE =
  process.env.NODE_ENV === "production" ? "__Host-bp_session" : "bp_session";

export const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days
