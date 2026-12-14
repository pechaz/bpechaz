"use client";

import { useSyncExternalStore } from "react";

import { BEST_KEY_PREFIX, type GameSlug } from "@/config/games";

/** Same-tab notifications (the `storage` event only fires in *other* tabs). */
const LOCAL_EVENT = "pip-games:best-updated";

export function notifyBestScore() {
  window.dispatchEvent(new Event(LOCAL_EVENT));
}

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(LOCAL_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(LOCAL_EVENT, onChange);
  };
}

/**
 * Read a game's best score from localStorage. Returns `null` on the server,
 * during hydration and when the visitor has not played yet. Scores never leave
 * the browser.
 */
export function useBestScore(slug: GameSlug): number | null {
  const raw = useSyncExternalStore(
    subscribe,
    () => {
      try {
        return localStorage.getItem(BEST_KEY_PREFIX + slug);
      } catch {
        return null;
      }
    },
    () => null
  );
  if (raw === null) return null;
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? n : null;
}
