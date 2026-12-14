"use server";

import { z } from "zod";

import { db } from "@/db";
import { contactMessages } from "@/db/schema";
import { rateLimit } from "@/lib/rate-limit";
import { getClientFingerprint } from "@/lib/request";

import { fail, succeed, type ActionResult } from "./types";
import { zodFieldErrors } from "./guard";

const schema = z.object({
  name: z.string().trim().min(1, "name_required").max(100, "too_long"),
  email: z.email("email_invalid").max(254, "too_long"),
  subject: z.string().trim().min(1, "subject_required").max(150, "too_long"),
  message: z
    .string()
    .trim()
    .min(10, "message_short")
    .max(5000, "message_long"),
  locale: z.enum(["en", "fa"]).catch("en"),
  /** Honeypot: real users never see or fill this field. */
  website: z.string().max(200).optional(),
});

export type ContactInput = z.input<typeof schema>;

export async function submitContactMessage(
  input: ContactInput
): Promise<ActionResult> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) return fail("invalid", zodFieldErrors(parsed.error));

  const data = parsed.data;
  // Bots fill every field. Pretend it worked and drop the submission.
  if (data.website) return succeed();

  try {
    const { ipHash, userAgent } = await getClientFingerprint();
    const limit = await rateLimit(`contact:${ipHash}`, 5, 60 * 60);
    if (!limit.ok) return fail("rate_limited");

    await db.insert(contactMessages).values({
      name: data.name,
      email: data.email.toLowerCase(),
      subject: data.subject,
      message: data.message,
      locale: data.locale,
      ipHash,
      userAgent,
    });
    return succeed();
  } catch (error) {
    console.error("[contact] failed to save message", error);
    return fail("server_error");
  }
}
