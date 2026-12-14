/**
 * Mini-games shown on /games. Every game is a self-contained, client-only page
 * served from `public/games/<slug>/` and embedded through an iframe. There is
 * no backend: scores live in the visitor's localStorage.
 */

export type GameSlug = "runner" | "maze" | "cart";

export interface GameDef {
  slug: GameSlug;
  /** Gradient used for the card glow and artwork backdrop. */
  accent: [string, string];
  /** Static Pip artwork used on the card (served from /public). */
  art: string;
  /** Decorative glyphs that float around Pip on the card. */
  props: string[];
  /** i18n key (inside `games.units`) for how the best score is labelled. */
  unit: "crystals" | "points";
  /** Preferred iframe aspect on large screens. */
  aspect: "portrait" | "wide";
}

export const GAMES: GameDef[] = [
  {
    slug: "runner",
    accent: ["#22d3ee", "#6366f1"],
    art: "/games/shared/pip-run.svg",
    props: ["💎", "🪵", "✨"],
    unit: "crystals",
    aspect: "wide",
  },
  {
    slug: "maze",
    accent: ["#a78bfa", "#e879f9"],
    art: "/games/shared/pip-idle.svg",
    props: ["🏆", "🎈", "🎁"],
    unit: "points",
    aspect: "wide",
  },
  {
    slug: "cart",
    accent: ["#fbbf24", "#f97316"],
    art: "/games/shared/pip-cheer.svg",
    props: ["🛒", "🪙", "🥤"],
    unit: "points",
    aspect: "portrait",
  },
];

export const GAME_SLUGS = GAMES.map((g) => g.slug);

export function getGame(slug: string): GameDef | undefined {
  return GAMES.find((g) => g.slug === slug);
}

export const BEST_KEY_PREFIX = "pip-games:best:";
