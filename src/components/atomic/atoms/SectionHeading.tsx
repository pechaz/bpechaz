interface SectionHeadingProps {
  title: string;
  subtitle?: string;
  className?: string;
  /** Small mono label above the title, e.g. "01 / Work". */
  eyebrow?: string;
  align?: "start" | "center";
}

export function SectionHeading({
  title,
  subtitle,
  className = "",
  eyebrow,
  align = "start",
}: SectionHeadingProps) {
  const center = align === "center";
  return (
    <div
      className={`mb-10 ${center ? "mx-auto text-center" : ""} ${className}`}
    >
      {eyebrow && (
        <p
          className={`font-mono-x mb-3 flex items-center gap-3 text-xs font-medium uppercase tracking-[0.22em] text-(--accent-primary) ${
            center ? "justify-center" : ""
          }`}
        >
          <span
            className="h-px w-8"
            style={{ background: "var(--grad)" }}
            aria-hidden
          />
          {eyebrow}
        </p>
      )}
      <h2 className="font-display text-3xl font-bold tracking-tight text-(--foreground) sm:text-4xl lg:text-5xl">
        {title}
      </h2>
      {subtitle && (
        <p
          className={`mt-4 max-w-2xl text-lg leading-relaxed text-(--foreground-muted) ${
            center ? "mx-auto" : ""
          }`}
        >
          {subtitle}
        </p>
      )}
    </div>
  );
}
