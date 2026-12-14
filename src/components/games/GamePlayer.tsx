"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useLocale, useTranslations } from "next-intl";

import { Button, ButtonLink } from "@/components/atomic/atoms/Button";
import { GAMES, type GameDef } from "@/config/games";
import { notifyBestScore } from "@/lib/useBestScore";

interface GameMessage {
  source: "pip-games";
  game: string;
  type: "start" | "score" | "finish";
  value?: number;
  best?: number;
  isBest?: boolean;
}

interface Toast {
  id: number;
  text: string;
  record: boolean;
}

const noopSubscribe = () => () => {};
const canFullscreen = () => document.fullscreenEnabled === true;

export function GamePlayer({ game }: { game: GameDef }) {
  const t = useTranslations("games");
  const locale = useLocale();
  const frameBox = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const [run, setRun] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [toast, setToast] = useState<Toast | null>(null);
  const fullscreenSupported = useSyncExternalStore(
    noopSubscribe,
    canFullscreen,
    () => false
  );

  const [a, b] = game.accent;
  const src = `/games/${game.slug}/index.html?lang=${locale}`;
  const unit = t(`units.${game.unit}`);

  // Scores and "new record" toasts from the embedded game (same origin, no network).
  useEffect(() => {
    let id = 0;
    const onMessage = (e: MessageEvent<GameMessage>) => {
      const d = e.data;
      if (e.origin !== window.location.origin) return;
      if (!d || d.source !== "pip-games" || d.game !== game.slug) return;
      if (d.type !== "finish") return;
      notifyBestScore();
      if (typeof d.value !== "number") return;
      id += 1;
      setToast({
        id,
        record: !!d.isBest,
        text: d.isBest
          ? t("newRecord", {
              value: new Intl.NumberFormat(locale).format(d.value),
              unit,
            })
          : t("scored", {
              value: new Intl.NumberFormat(locale).format(d.value),
              unit,
            }),
      });
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [game.slug, locale, t, unit]);

  useEffect(() => {
    if (!toast) return;
    const h = window.setTimeout(() => setToast(null), 4500);
    return () => window.clearTimeout(h);
  }, [toast]);

  // The iframe is server-rendered, so its `load` event can fire before React
  // hydrates and attaches `onLoad`. Poll briefly so the overlay never sticks.
  useEffect(() => {
    let tries = 0;
    const poll = window.setInterval(() => {
      tries += 1;
      const el = frame.current;
      const done =
        el?.contentDocument?.readyState === "complete" &&
        el.contentWindow?.location.href !== "about:blank";
      if (done || tries > 40) {
        window.clearInterval(poll);
        setLoaded(true);
      }
    }, 150);
    return () => window.clearInterval(poll);
  }, [run]);

  useEffect(() => {
    const onChange = () => setFullscreen(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  const restart = useCallback(() => {
    setLoaded(false);
    setRun((n) => n + 1);
  }, []);

  const toggleFullscreen = useCallback(() => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void frameBox.current?.requestFullscreen?.();
  }, []);

  const others = GAMES.filter((g) => g.slug !== game.slug);
  const portrait = game.aspect === "portrait";

  return (
    <main className="mx-auto w-full max-w-7xl px-4 pb-20 pt-10 sm:px-6 lg:px-8">
      {/* Title bar */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-4">
          <Link
            href={`/${locale}/games`}
            className="glass inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-(--foreground-muted) transition-colors hover:text-(--foreground)"
            aria-label={t("backToGames")}
          >
            <span className="rtl:rotate-180" aria-hidden>
              ←
            </span>
          </Link>
          <div className="min-w-0">
            <h1 className="font-display truncate text-2xl font-bold tracking-tight text-(--foreground) sm:text-3xl">
              <span
                className="bg-clip-text text-transparent"
                style={{ backgroundImage: `linear-gradient(110deg, ${a}, ${b})` }}
              >
                {t(`items.${game.slug}.title`)}
              </span>
            </h1>
            <p className="truncate text-sm text-(--foreground-muted)">
              {t(`items.${game.slug}.tag`)}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={restart}>
            <span aria-hidden>↻</span>
            {t("restart")}
          </Button>
          {fullscreenSupported && (
            <Button variant="secondary" size="sm" onClick={toggleFullscreen}>
              <span aria-hidden>⛶</span>
              {fullscreen ? t("exitFullscreen") : t("fullscreen")}
            </Button>
          )}
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
        {/* Stage */}
        <div className="relative">
          <div
            className="absolute -inset-4 -z-10 rounded-[2.5rem] opacity-60 blur-3xl"
            style={{
              background: `radial-gradient(60% 60% at 30% 20%, ${a}40, transparent), radial-gradient(60% 60% at 80% 90%, ${b}40, transparent)`,
            }}
            aria-hidden
          />
          <div
            ref={frameBox}
            className={`glass relative mx-auto w-full overflow-hidden rounded-3xl bg-black shadow-(--shadow-md) ${
              portrait
                ? "max-w-[520px] h-[min(86vh,860px)] min-h-[560px]"
                : "h-[min(78vh,720px)] min-h-[460px]"
            } ${fullscreen ? "h-screen! max-w-none! rounded-none!" : ""}`}
          >
            {!loaded && (
              <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-4 bg-(--background-secondary)">
                <Image
                  src={game.art}
                  alt=""
                  width={90}
                  height={111}
                  unoptimized
                  loading="eager"
                  className="float-y h-24 w-auto"
                />
                <p className="text-sm text-(--foreground-muted)">{t("loading")}</p>
              </div>
            )}
            <iframe
              key={run}
              ref={frame}
              src={src}
              title={t(`items.${game.slug}.title`)}
              className="absolute inset-0 h-full w-full border-0"
              allow="fullscreen; autoplay"
              onLoad={() => {
                setLoaded(true);
                frame.current?.contentWindow?.focus();
              }}
            />
            {toast && (
              <div
                key={toast.id}
                role="status"
                className="animate-fade-up pointer-events-none absolute inset-x-0 top-4 z-20 flex justify-center px-4"
              >
                <div
                  className="rounded-full px-5 py-2.5 text-sm font-semibold text-white shadow-xl"
                  style={{
                    background: toast.record
                      ? "linear-gradient(110deg,#f59e0b,#ef4444)"
                      : `linear-gradient(110deg, ${a}, ${b})`,
                  }}
                >
                  {toast.record && <span aria-hidden>🏆 </span>}
                  {toast.text}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Side panel */}
        <aside className="flex flex-col gap-6">
          <div className="spot glass rounded-2xl p-6">
            <h2 className="font-display mb-3 text-lg font-semibold text-(--foreground)">
              {t("howToPlay")}
            </h2>
            <p className="mb-4 text-[15px] leading-relaxed text-(--foreground-muted)">
              {t(`items.${game.slug}.summary`)}
            </p>
            <ul className="space-y-3 text-[15px] text-(--foreground-muted)">
              <li className="flex gap-3">
                <span aria-hidden>⌨️</span>
                <span>{t(`items.${game.slug}.keys`)}</span>
              </li>
              <li className="flex gap-3">
                <span aria-hidden>👆</span>
                <span>{t(`items.${game.slug}.touch`)}</span>
              </li>
              <li className="flex gap-3">
                <span aria-hidden>🎯</span>
                <span>{t(`items.${game.slug}.goal`)}</span>
              </li>
            </ul>
            <p className="mt-5 border-t border-(--border) pt-4 text-xs text-(--foreground-subtle)">
              {t("localOnly")}
            </p>
          </div>

          <div className="spot glass rounded-2xl p-6">
            <h2 className="font-display mb-4 text-lg font-semibold text-(--foreground)">
              {t("moreGames")}
            </h2>
            <ul className="space-y-3">
              {others.map((g) => (
                <li key={g.slug}>
                  <Link
                    href={`/${locale}/games/${g.slug}`}
                    className="group flex items-center gap-3 rounded-xl p-2 transition-colors hover:bg-(--hover-bg)"
                  >
                    <span
                      className="flex h-14 w-14 shrink-0 items-end justify-center overflow-hidden rounded-xl"
                      style={{
                        background: `linear-gradient(135deg, ${g.accent[0]}55, ${g.accent[1]}55)`,
                      }}
                    >
                      <Image
                        src={g.art}
                        alt=""
                        width={40}
                        height={50}
                        unoptimized
                        className="h-12 w-auto transition-transform group-hover:scale-110"
                      />
                    </span>
                    <span className="min-w-0">
                      <span className="font-display block truncate font-semibold text-(--foreground)">
                        {t(`items.${g.slug}.title`)}
                      </span>
                      <span className="block truncate text-sm text-(--foreground-subtle)">
                        {t(`items.${g.slug}.tag`)}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
            <ButtonLink
              href={`/${locale}/games`}
              variant="ghost"
              size="sm"
              className="mt-4 w-full"
            >
              {t("allGames")}
            </ButtonLink>
          </div>
        </aside>
      </div>
    </main>
  );
}
