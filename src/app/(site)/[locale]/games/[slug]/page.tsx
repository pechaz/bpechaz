import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { GamePlayer } from "@/components/games/GamePlayer";
import { GAMES, getGame } from "@/config/games";
import { locales } from "@/i18n/config";

type Params = Promise<{ locale: string; slug: string }>;

export function generateStaticParams() {
  return locales.flatMap((locale) =>
    GAMES.map((game) => ({ locale, slug: game.slug }))
  );
}

export async function generateMetadata({
  params,
}: {
  params: Params;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const game = getGame(slug);
  if (!game) return {};
  const t = await getTranslations({ locale, namespace: "games" });

  return {
    title: t(`items.${game.slug}.title`),
    description: t(`items.${game.slug}.summary`),
  };
}

export default async function GamePage({ params }: { params: Params }) {
  const { slug } = await params;
  const game = getGame(slug);
  if (!game) notFound();

  return <GamePlayer game={game} />;
}
