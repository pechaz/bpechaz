import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";

import { MAX_RANGE_DAYS, getAvailableSlots } from "@/lib/booking/availability";
import { rateLimit } from "@/lib/rate-limit";
import { getClientFingerprint } from "@/lib/request";

const query = z.object({
  from: z.iso.datetime(),
  to: z.iso.datetime(),
  duration: z.coerce.number().int().positive(),
});

export async function GET(request: NextRequest) {
  const parsed = query.safeParse(
    Object.fromEntries(request.nextUrl.searchParams)
  );
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid_query" }, { status: 400 });
  }

  const from = new Date(parsed.data.from);
  const to = new Date(parsed.data.to);
  if (
    to <= from ||
    to.getTime() - from.getTime() > MAX_RANGE_DAYS * 86_400_000
  ) {
    return NextResponse.json({ error: "invalid_range" }, { status: 400 });
  }

  try {
    const { ipHash } = await getClientFingerprint();
    const limit = await rateLimit(`slots:${ipHash}`, 120, 10 * 60);
    if (!limit.ok) {
      return NextResponse.json(
        { error: "rate_limited" },
        { status: 429, headers: { "retry-after": String(limit.retryAfterSeconds) } }
      );
    }

    const { slots } = await getAvailableSlots(from, to, parsed.data.duration);
    return NextResponse.json(
      { slots: slots.map((s) => s.toISOString()) },
      { headers: { "cache-control": "private, max-age=10" } }
    );
  } catch (error) {
    console.error("[api/book/slots]", error);
    return NextResponse.json({ error: "server_error" }, { status: 500 });
  }
}
