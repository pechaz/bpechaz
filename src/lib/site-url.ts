import { SITE_URL } from "@/config/constants";

/** Public origin of the site. Override with APP_URL for previews/local. */
export function siteUrl(): string {
  return (process.env.APP_URL || SITE_URL).replace(/\/$/, "");
}
