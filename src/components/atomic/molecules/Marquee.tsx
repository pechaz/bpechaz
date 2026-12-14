interface MarqueeProps {
  items: string[];
  reverse?: boolean;
}

const DOTS = ["#22d3ee", "#8b7bff", "#e879f9", "#fb923c", "#34d399"];

/** Infinite, pausable skill ticker. The list is doubled for a seamless loop. */
export function Marquee({ items, reverse = false }: MarqueeProps) {
  const row = [...items, ...items];
  return (
    <div className={`marquee ${reverse ? "reverse" : ""}`} dir="ltr">
      <div className="marquee-track">
        {row.map((item, i) => (
          <span
            key={`${item}-${i}`}
            aria-hidden={i >= items.length}
            className="glass me-3 inline-flex shrink-0 items-center gap-2.5 rounded-full px-5 py-2.5 text-sm font-medium text-(--foreground-secondary)"
          >
            <span
              className="h-1.5 w-1.5 rounded-full"
              style={{ background: DOTS[i % DOTS.length] }}
            />
            {item}
          </span>
        ))}
      </div>
    </div>
  );
}
