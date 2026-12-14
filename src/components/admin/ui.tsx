import Link from "next/link";
import type { ReactNode } from "react";

import { Icon, type IconName } from "./icons";

export type Tone =
  | "neutral"
  | "primary"
  | "success"
  | "warning"
  | "danger"
  | "violet"
  | "cyan";

const mix = (color: string, pct: number) =>
  `color-mix(in srgb, ${color} ${pct}%, transparent)`;

const TONES: Record<Tone, { bg: string; fg: string }> = {
  neutral: { bg: "var(--tag-default-bg)", fg: "var(--foreground-muted)" },
  primary: { bg: "var(--tag-primary-bg)", fg: "var(--tag-primary-text)" },
  success: { bg: "var(--success-bg)", fg: "var(--success-text)" },
  warning: {
    bg: mix("var(--accent-amber)", 16),
    fg: "color-mix(in srgb, var(--accent-amber) 62%, var(--foreground))",
  },
  danger: { bg: mix("var(--danger-text)", 14), fg: "var(--danger-text)" },
  violet: { bg: mix("var(--accent-violet)", 16), fg: "var(--tag-primary-text)" },
  cyan: {
    bg: mix("var(--accent-cyan)", 14),
    fg: "color-mix(in srgb, var(--accent-cyan) 70%, var(--foreground))",
  },
};

export function toneVar(tone: Tone) {
  return TONES[tone];
}

export function cx(...parts: (string | false | null | undefined)[]) {
  return parts.filter(Boolean).join(" ");
}

export function Badge({
  tone = "neutral",
  dot,
  children,
  className,
}: {
  tone?: Tone;
  dot?: boolean;
  children: ReactNode;
  className?: string;
}) {
  const t = TONES[tone];
  return (
    <span
      className={cx(
        "font-mono-x inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-medium leading-none",
        className
      )}
      style={{ background: t.bg, color: t.fg }}
    >
      {dot && (
        <span
          className="h-1.5 w-1.5 rounded-full"
          style={{ background: "currentColor" }}
        />
      )}
      {children}
    </span>
  );
}

export function PageHeader({
  title,
  description,
  actions,
  eyebrow,
}: {
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
  eyebrow?: string;
}) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {eyebrow && (
          <p className="font-mono-x mb-2 flex items-center gap-2.5 text-[11px] font-medium uppercase tracking-[0.2em] text-(--accent-primary)">
            <span className="h-px w-6" style={{ background: "var(--grad)" }} />
            {eyebrow}
          </p>
        )}
        <h1 className="font-display text-2xl font-semibold tracking-tight text-(--foreground) sm:text-3xl">
          {title}
        </h1>
        {description && (
          <p className="mt-1.5 max-w-2xl text-sm text-(--foreground-muted)">
            {description}
          </p>
        )}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Panel({
  title,
  description,
  actions,
  children,
  className,
  bodyClassName,
  flush,
}: {
  title?: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
  /** Remove body padding (tables, lists). */
  flush?: boolean;
}) {
  return (
    <section
      className={cx(
        "glass overflow-hidden rounded-2xl shadow-(--shadow-sm)",
        className
      )}
    >
      {(title || actions) && (
        <header className="flex items-center justify-between gap-3 border-b border-(--border) px-5 py-4">
          <div className="min-w-0">
            {title && (
              <h2 className="font-display text-[15px] font-semibold text-(--foreground)">
                {title}
              </h2>
            )}
            {description && (
              <p className="mt-0.5 text-xs text-(--foreground-subtle)">
                {description}
              </p>
            )}
          </div>
          {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
        </header>
      )}
      <div className={cx(!flush && "p-5", bodyClassName)}>{children}</div>
    </section>
  );
}

export function StatCard({
  label,
  value,
  hint,
  icon,
  tone = "primary",
  href,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  icon: IconName;
  tone?: Tone;
  href?: string;
}) {
  const t = TONES[tone];
  const body = (
    <div className="spot glass group relative h-full overflow-hidden rounded-2xl p-5 shadow-(--shadow-sm) transition-colors hover:border-(--border-hover)">
      <div className="flex items-start justify-between">
        <p className="font-mono-x text-[11px] font-medium uppercase tracking-[0.16em] text-(--foreground-subtle)">
          {label}
        </p>
        <span
          className="flex h-9 w-9 items-center justify-center rounded-xl"
          style={{ background: t.bg, color: t.fg }}
        >
          <Icon name={icon} size={17} />
        </span>
      </div>
      <p className="font-display mt-4 text-4xl font-semibold tracking-tight text-(--foreground) tabular-nums">
        {value}
      </p>
      {hint && <p className="mt-1.5 text-xs text-(--foreground-muted)">{hint}</p>}
    </div>
  );
  return href ? (
    <Link href={href} className="block h-full">
      {body}
    </Link>
  ) : (
    body
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: IconName;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
      <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-(--accent-primary-muted) text-(--accent-primary)">
        <Icon name={icon} size={22} />
      </span>
      <p className="font-display text-base font-semibold text-(--foreground)">
        {title}
      </p>
      {description && (
        <p className="mt-1 max-w-sm text-sm text-(--foreground-muted)">
          {description}
        </p>
      )}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Avatar({ name, size = 36 }: { name: string; size?: number }) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
  return (
    <span
      className="font-display flex shrink-0 items-center justify-center rounded-xl font-semibold text-white"
      style={{
        width: size,
        height: size,
        fontSize: size * 0.38,
        background: "var(--grad-btn)",
        boxShadow: "0 6px 18px -6px rgba(124,79,240,0.7)",
      }}
    >
      {initials || "?"}
    </span>
  );
}

export const inputClass =
  "block w-full rounded-xl border border-(--border) bg-(--tag-default-bg) px-3.5 py-2.5 text-sm text-(--foreground) transition-colors placeholder:text-(--foreground-subtle) focus:border-(--accent-primary) focus:outline-none focus:ring-2 focus:ring-(--focus-ring)/40 disabled:opacity-60";

export function Field({
  label,
  hint,
  error,
  htmlFor,
  children,
  className,
}: {
  label: string;
  hint?: ReactNode;
  error?: string;
  htmlFor?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <label
        htmlFor={htmlFor}
        className="font-mono-x mb-1.5 block text-[11px] font-medium uppercase tracking-[0.14em] text-(--foreground-subtle)"
      >
        {label}
      </label>
      {children}
      {error ? (
        <p className="mt-1.5 text-xs text-(--danger-text)">{error}</p>
      ) : (
        hint && <p className="mt-1.5 text-xs text-(--foreground-subtle)">{hint}</p>
      )}
    </div>
  );
}

/** Key/value line used on detail pages. */
export function Meta({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div>
      <dt className="font-mono-x text-[11px] font-medium uppercase tracking-[0.14em] text-(--foreground-subtle)">
        {label}
      </dt>
      <dd className="mt-1 text-sm text-(--foreground)">{children}</dd>
    </div>
  );
}
