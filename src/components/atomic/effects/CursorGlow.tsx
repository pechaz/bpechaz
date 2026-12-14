"use client";

import { useEffect, useRef } from "react";

/**
 * One delegated pointer listener powers every interactive surface:
 *  - a soft page-level glow that trails the cursor
 *  - `.spot` elements get --mx/--my for their spotlight + gradient edge
 *  - `[data-tilt]` elements get a subtle 3D tilt (--rx/--ry)
 * Disabled on touch devices and for reduced-motion users.
 */
export function CursorGlow() {
  const glowRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!fine.matches || reduce.matches) return;

    const glow = glowRef.current;
    let raf = 0;
    let lastTilt: HTMLElement | null = null;
    let event: PointerEvent | null = null;

    const resetTilt = () => {
      if (!lastTilt) return;
      lastTilt.style.setProperty("--rx", "0deg");
      lastTilt.style.setProperty("--ry", "0deg");
      lastTilt = null;
    };

    const frame = () => {
      raf = 0;
      const e = event;
      if (!e) return;

      if (glow) {
        glow.dataset.on = "true";
        glow.style.setProperty("--cx", `${e.clientX}px`);
        glow.style.setProperty("--cy", `${e.clientY}px`);
      }

      const target = e.target as HTMLElement | null;
      const spot = target?.closest<HTMLElement>(".spot");
      if (spot) {
        const r = spot.getBoundingClientRect();
        spot.style.setProperty("--mx", `${e.clientX - r.left}px`);
        spot.style.setProperty("--my", `${e.clientY - r.top}px`);
      }

      const tilt = target?.closest<HTMLElement>("[data-tilt]") ?? null;
      if (tilt !== lastTilt) resetTilt();
      if (tilt) {
        const r = tilt.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5;
        const py = (e.clientY - r.top) / r.height - 0.5;
        const max = Number(tilt.dataset.tilt) || 5;
        tilt.style.setProperty("--ry", `${(px * max * 2).toFixed(2)}deg`);
        tilt.style.setProperty("--rx", `${(-py * max * 2).toFixed(2)}deg`);
        lastTilt = tilt;
      }
    };

    const onMove = (e: PointerEvent) => {
      event = e;
      if (!raf) raf = requestAnimationFrame(frame);
    };
    const onLeave = () => {
      if (glow) glow.dataset.on = "false";
      resetTilt();
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    return () => {
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return <div ref={glowRef} className="cursor-glow" aria-hidden />;
}
