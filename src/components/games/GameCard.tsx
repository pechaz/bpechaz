"use client";

import Image from "next/image";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";

import type { GameDef } from "@/config/games";
import { useBestScore } from "@/lib/useBestScore";

interface GameCardProps {
  game: GameDef;
  /** Compact variant used by the home page teaser. */
  compact?: boolean;
}

export function GameCard({ game, compact = false }: GameCardProps) {
  const t = useTranslations("games");
  const locale = useLocale();
  const best = useBestScore(game.slug);
  const [a, b] = game.accent;

  return (
    <Link
      href={`/${locale}/games/${game.slug}`}
      className="group spot glass relative flex h-full flex-col overflow-hidden rounded-3xl shadow-(--shadow-sm) transition-[transform,box-shadow,border-color] duration-300 hover:-translate-y-1.5 hover:border-(--border-hover) hover:shadow-(--shadow-md) focus:outline-none focus-visible:ring-2 focus-visible:ring-(--focus-ring)"
      style={{ "--a": a, "--b": b } as React.CSSProperties}
    >
      {/* Artwork */}
      <div
        className={`relative isolate flex items-end justify-center overflow-hidden ${
          compact ? "h-44" : "h-56"
        }`}
        style={{
          background: `radial-gradient(70% 90% at 50% 100%, ${a}55, transparent 70%), radial-gradient(60% 70% at 85% 0%, ${b}44, transparent 70%)`,
        }}
      >
        <div
          className="absolute inset-0 -z-10 opacity-40"
          style={{
            backgroundImage:
              "linear-gradient(var(--grid-line) 1px, transparent 1px), linear-gradient(90deg, var(--grid-line) 1px, transparent 1px)",
            backgroundSize: "28px 28px",
            maskImage: "linear-gradient(to top, #000, transparent)",
          }}
          aria-hidden
        />
        <span
          className="font-display absolute start-5 top-5 rounded-full px-3 py-1 text-xs font-semibold text-white shadow-lg"
          style={{ background: `linear-gradient(110deg, ${a}, ${b})` }}
        >
          {t(`items.${game.slug}.tag`)}
        </span>
        {game.props.map((glyph, i) => (
          <span
            key={glyph}
            aria-hidden
            className="float-y absolute text-3xl drop-shadow-lg select-none"
            style={
              {
                "--d": `${-i * 1.7}s`,
                insetInlineStart: ["10%", "78%", "60%"][i],
                top: ["52%", "34%", "8%"][i],
                fontSize: ["2rem", "1.75rem", "1.4rem"][i],
              } as React.CSSProperties
            }
          >
            {glyph}
          </span>
        ))}
        <Image
          src={game.art}
          alt=""
          width={150}
          height={185}
          unoptimized
          draggable={false}
          className="float-y h-[88%] w-auto drop-shadow-[0_18px_22px_rgba(20,12,80,0.45)] transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-3 rtl:group-hover:rotate-3"
        />
      </div>

      {/* Copy */}
      <div className="flex flex-1 flex-col p-6">
        <h3 className="font-display text-2xl font-bold tracking-tight text-(--foreground)">
          {t(`items.${game.slug}.title`)}
        </h3>
        <p className="mt-2 text-[15px] leading-relaxed text-(--foreground-muted)">
          {t(`items.${game.slug}.summary`)}
        </p>

        <div className="mt-auto flex items-center justify-between gap-3 pt-6">
          <span className="text-sm text-(--foreground-subtle)">
            {best !== null ? (
              <>
                <span aria-hidden>🏆 </span>
                {t("yourBest", {
                  value: new Intl.NumberFormat(locale).format(best),
                  unit: t(`units.${game.unit}`),
                })}
              </>
            ) : (
              t("notPlayed")
            )}
          </span>
          <span
            className="inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold text-white shadow-md transition-transform duration-200 group-hover:scale-105"
            style={{ background: `linear-gradient(110deg, ${a}, ${b})` }}
          >
            {t("play")}
            <span className="inline-block rtl:rotate-180" aria-hidden>
              →
            </span>
          </span>
        </div>
      </div>
    </Link>
  );
}
