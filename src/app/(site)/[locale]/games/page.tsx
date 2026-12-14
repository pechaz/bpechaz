import Image from "next/image";
import { getTranslations } from "next-intl/server";

import { Reveal } from "@/components/atomic/atoms/Reveal";
import { SectionHeading } from "@/components/atomic/atoms/SectionHeading";
import { GameCard } from "@/components/games/GameCard";
import { GAMES } from "@/config/games";

export default async function GamesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "games" });

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="relative mb-14 grid items-center gap-8 md:grid-cols-[1fr_auto]">
        <SectionHeading
          eyebrow={t("eyebrow")}
          title={t("title")}
          subtitle={t("subtitle")}
          className="mb-0"
        />
        <div className="relative hidden h-44 w-44 md:block" aria-hidden>
          <div
            className="absolute inset-0 rounded-full blur-3xl"
            style={{
              background:
                "radial-gradient(closest-side, var(--glow-b), transparent)",
            }}
          />
          <Image
            src="/games/shared/pip-cheer.svg"
            alt=""
            width={140}
            height={173}
            unoptimized
            priority
            className="float-y relative mx-auto h-full w-auto"
          />
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
        {GAMES.map((game, i) => (
          <Reveal key={game.slug} delay={i * 90}>
            <GameCard game={game} />
          </Reveal>
        ))}
      </div>

      <p className="mx-auto mt-12 max-w-2xl text-center text-sm text-(--foreground-subtle)">
        {t("footnote")}
      </p>
    </main>
  );
}
