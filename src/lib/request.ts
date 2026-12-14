import "server-only";
import { headers } from "next/headers";

import { hmacHex } from "@/lib/crypto";

/** Best-effort client IP (Vercel sets x-forwarded-for / x-real-ip). */
export async function getClientIp(): Promise<string> {
  const h = await headers();
  const forwarded = h.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || h.get("x-real-ip") || "unknown";
}

export async function getClientFingerprint() {
  const h = await headers();
  const ip = await getClientIp();
  return {
    ipHash: hmacHex(`ip:${ip}`),
    userAgent: (h.get("user-agent") ?? "").slice(0, 300) || null,
  };
}
