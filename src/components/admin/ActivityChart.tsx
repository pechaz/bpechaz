type Point = { day: string; messages: number; meetings: number };

/** 14-day activity chart built from plain elements (no chart library). */
export function ActivityChart({ data }: { data: Point[] }) {
  const max = Math.max(4, ...data.map((d) => Math.max(d.messages, d.meetings)));
  const ticks = [max, Math.round(max / 2), 0];

  return (
    <div>
      <div className="relative flex h-44 gap-3">
        <div className="font-mono-x flex w-5 shrink-0 flex-col justify-between text-[10px] text-(--foreground-subtle)">
          {ticks.map((t, i) => (
            <span key={i}>{t}</span>
          ))}
        </div>
        <div className="relative flex-1">
          <div className="pointer-events-none absolute inset-0 flex flex-col justify-between">
            {ticks.map((_, i) => (
              <div key={i} className="border-t border-dashed border-(--border)" />
            ))}
          </div>
          <div className="relative flex h-full items-end gap-1.5 sm:gap-2.5">
            {data.map((d) => {
              const date = new Date(`${d.day}T00:00:00Z`);
              const label = new Intl.DateTimeFormat("en-GB", {
                timeZone: "UTC",
                day: "numeric",
                month: "short",
              }).format(date);
              return (
                <div
                  key={d.day}
                  className="group flex h-full flex-1 items-end justify-center gap-0.5"
                  title={`${label}: ${d.messages} message(s), ${d.meetings} booking(s)`}
                >
                  <div
                    className="w-full max-w-3 rounded-t-md transition-opacity group-hover:opacity-100"
                    style={{
                      height: `${(d.messages / max) * 100}%`,
                      minHeight: d.messages ? 4 : 2,
                      background: d.messages
                        ? "linear-gradient(180deg, var(--accent-violet), var(--accent-primary))"
                        : "var(--border)",
                      opacity: d.messages ? 0.9 : 1,
                    }}
                  />
                  <div
                    className="w-full max-w-3 rounded-t-md transition-opacity group-hover:opacity-100"
                    style={{
                      height: `${(d.meetings / max) * 100}%`,
                      minHeight: d.meetings ? 4 : 2,
                      background: d.meetings
                        ? "linear-gradient(180deg, var(--accent-cyan), var(--accent-green))"
                        : "var(--border)",
                      opacity: d.meetings ? 0.9 : 1,
                    }}
                  />
                </div>
              );
            })}
          </div>
        </div>
      </div>
      <div className="ms-8 mt-2 flex gap-1.5 sm:gap-2.5">
        {data.map((d, i) => (
          <span
            key={d.day}
            className="font-mono-x flex-1 text-center text-[9px] text-(--foreground-subtle)"
          >
            {i % 2 === 0 ? d.day.slice(8) : ""}
          </span>
        ))}
      </div>
      <div className="font-mono-x mt-4 flex items-center gap-5 text-[11px] text-(--foreground-muted)">
        <span className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-sm" style={{ background: "var(--accent-violet)" }} />
          Messages
        </span>
        <span className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-sm" style={{ background: "var(--accent-cyan)" }} />
          Bookings
        </span>
      </div>
    </div>
  );
}
