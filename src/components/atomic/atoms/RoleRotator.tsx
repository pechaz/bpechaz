"use client";

import { useEffect, useState } from "react";

/** Types and erases each phrase in turn. Shows the first phrase statically for reduced motion. */
export function RoleRotator({ phrases }: { phrases: string[] }) {
  const [index, setIndex] = useState(0);
  const [length, setLength] = useState(phrases[0]?.length ?? 0);

  useEffect(() => {
    if (phrases.length < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;
    let i = 0;
    let len = phrases[0].length;
    let deleting = false;

    const step = () => {
      if (cancelled) return;
      const full = phrases[i];
      let wait = deleting ? 28 : 55;

      if (!deleting && len === full.length) {
        deleting = true;
        wait = 1800;
      } else if (deleting && len === 0) {
        deleting = false;
        i = (i + 1) % phrases.length;
        wait = 260;
        setIndex(i);
      } else {
        len += deleting ? -1 : 1;
        setLength(len);
      }
      timer = setTimeout(step, wait);
    };

    timer = setTimeout(step, 1800);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [phrases]);

  const text = phrases[index] ?? "";
  return (
    <span aria-label={phrases.join(", ")}>
      <span aria-hidden>{text.slice(0, length)}</span>
      <span className="caret" aria-hidden />
    </span>
  );
}
