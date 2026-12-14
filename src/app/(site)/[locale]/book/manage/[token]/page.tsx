import type { Metadata } from "next";
import { eq } from "drizzle-orm";
import { getTranslations } from "next-intl/server";

import { ButtonLink } from "@/components/atomic/atoms/Button";
import { Card } from "@/components/atomic/atoms/Card";
import { SectionHeading } from "@/components/atomic/atoms/SectionHeading";
import { ManageBooking } from "@/components/booking/ManageBooking";
import { db } from "@/db";
import { meetings } from "@/db/schema";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default async function ManageBookingPage({
  params,
}: {
  params: Promise<{ locale: string; token: string }>;
}) {
  const { locale, token } = await params;
  const t = await getTranslations({ locale, namespace: "booking" });

  const [meeting] =
    token.length >= 16 && token.length <= 64
      ? await db
          .select()
          .from(meetings)
          .where(eq(meetings.publicToken, token))
          .limit(1)
      : [];

  if (!meeting) {
    return (
      <main className="mx-auto w-full max-w-2xl px-4 py-12 sm:px-6">
        <Card className="text-center">
          <h1 className="text-xl font-semibold text-(--foreground)">
            {t("manageNotFoundTitle")}
          </h1>
          <p className="mt-2 text-(--foreground-muted)">
            {t("manageNotFoundText")}
          </p>
          <ButtonLink href={`/${locale}/book`} className="mt-6">
            {t("bookNew")}
          </ButtonLink>
        </Card>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-12 sm:px-6">
      <SectionHeading eyebrow={t("eyebrow")} title={t("manageTitle")} />
      <ManageBooking
        token={token}
        status={meeting.status}
        startsAt={meeting.startsAt.toISOString()}
        endsAt={meeting.endsAt.toISOString()}
        timezone={meeting.guestTimezone}
        durationMinutes={meeting.durationMinutes}
        meetLink={meeting.meetLink}
        cancelReason={meeting.cancelReason}
      />
    </main>
  );
}
