import type { Metadata } from "next";
import { count } from "drizzle-orm";
import { getTranslations } from "next-intl/server";

import { ButtonLink } from "@/components/atomic/atoms/Button";
import { Card } from "@/components/atomic/atoms/Card";
import { SectionHeading } from "@/components/atomic/atoms/SectionHeading";
import { BookingFlow } from "@/components/booking/BookingFlow";
import { db } from "@/db";
import { availabilityRules } from "@/db/schema";
import { getBookingSettings } from "@/lib/booking/settings";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "booking" });
  return { title: t("metaTitle"), description: t("subtitle") };
}

export default async function BookPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "booking" });
  const [settings, [rules]] = await Promise.all([
    getBookingSettings(),
    db.select({ n: count() }).from(availabilityRules),
  ]);

  const unavailable = !settings.enabled
    ? { title: t("pausedTitle"), text: t("pausedText") }
    : rules.n === 0
      ? { title: t("noHoursTitle"), text: t("noHoursText") }
      : null;

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <SectionHeading
        eyebrow={t("eyebrow")}
        title={t("title")}
        subtitle={t("subtitle")}
      />

      {unavailable ? (
        <Card className="mx-auto max-w-xl text-center">
          <h2 className="text-xl font-semibold text-(--foreground)">
            {unavailable.title}
          </h2>
          <p className="mt-2 text-(--foreground-muted)">{unavailable.text}</p>
          <ButtonLink href={`/${locale}/contact`} className="mt-6">
            {t("sendMessage")}
          </ButtonLink>
        </Card>
      ) : (
        <BookingFlow
          settings={{
            title: settings.title,
            description: settings.description,
            durations: settings.durations,
            defaultDuration: settings.defaultDuration,
            maxDaysAhead: settings.maxDaysAhead,
          }}
        />
      )}
    </main>
  );
}
