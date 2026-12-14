import Link from "next/link";

import { Icon } from "./icons";
import { cx } from "./ui";

function href(
  base: string,
  params: Record<string, string | number | undefined>
) {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== "" && v !== 1) sp.set(k, String(v));
  }
  const qs = sp.toString();
  return qs ? `${base}?${qs}` : base;
}

export function FilterTabs({
  base,
  active,
  q,
  tabs,
}: {
  base: string;
  active: string;
  q?: string;
  tabs: { value: string; label: string; count?: number; isDefault?: boolean }[];
}) {
  return (
    <div className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-1" role="tablist">
      {tabs.map((tab) => {
        const isActive = tab.value === active;
        return (
          <Link
            key={tab.value}
            role="tab"
            aria-selected={isActive}
            href={href(base, { status: tab.isDefault ? undefined : tab.value, q })}
            className={cx(
              "flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-medium transition-colors",
              isActive
                ? "bg-(--accent-primary-muted) text-(--foreground)"
                : "text-(--foreground-muted) hover:bg-(--hover-bg) hover:text-(--foreground)"
            )}
          >
            {tab.label}
            {tab.count !== undefined && (
              <span
                className={cx(
                  "font-mono-x rounded-md px-1.5 py-0.5 text-[10px]",
                  isActive
                    ? "bg-(--accent-primary) text-(--accent-primary-foreground)"
                    : "bg-(--tag-default-bg) text-(--foreground-subtle)"
                )}
              >
                {tab.count}
              </span>
            )}
          </Link>
        );
      })}
    </div>
  );
}

export function SearchForm({
  action,
  q,
  status,
  placeholder,
}: {
  action: string;
  q?: string;
  status?: string;
  placeholder: string;
}) {
  return (
    <form action={action} method="get" className="relative w-full sm:w-72">
      {status && <input type="hidden" name="status" value={status} />}
      <Icon
        name="search"
        size={16}
        className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-(--foreground-subtle)"
      />
      <input
        type="search"
        name="q"
        defaultValue={q}
        placeholder={placeholder}
        aria-label={placeholder}
        className="block w-full rounded-xl border border-(--border) bg-(--tag-default-bg) py-2.5 pe-3.5 ps-10 text-sm text-(--foreground) placeholder:text-(--foreground-subtle) focus:border-(--accent-primary) focus:outline-none focus:ring-2 focus:ring-(--focus-ring)/40"
      />
    </form>
  );
}

export function Pagination({
  base,
  page,
  total,
  pageSize,
  params,
}: {
  base: string;
  page: number;
  total: number;
  pageSize: number;
  params: Record<string, string | undefined>;
}) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (pages <= 1) return null;
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);

  const item = (target: number, icon: "chevronLeft" | "chevronRight", label: string, disabled: boolean) =>
    disabled ? (
      <span className="flex h-9 w-9 items-center justify-center rounded-lg text-(--foreground-subtle) opacity-40" aria-hidden>
        <Icon name={icon} size={16} className="rtl:rotate-180" />
      </span>
    ) : (
      <Link
        href={href(base, { ...params, page: target })}
        aria-label={label}
        className="flex h-9 w-9 items-center justify-center rounded-lg text-(--foreground-muted) transition-colors hover:bg-(--hover-bg) hover:text-(--foreground)"
      >
        <Icon name={icon} size={16} className="rtl:rotate-180" />
      </Link>
    );

  return (
    <div className="flex items-center justify-between border-t border-(--border) px-5 py-3">
      <p className="font-mono-x text-[11px] text-(--foreground-subtle)">
        {from}–{to} of {total}
      </p>
      <div className="flex items-center gap-1">
        {item(page - 1, "chevronLeft", "Previous page", page <= 1)}
        <span className="font-mono-x px-2 text-xs text-(--foreground-muted)">
          {page} / {pages}
        </span>
        {item(page + 1, "chevronRight", "Next page", page >= pages)}
      </div>
    </div>
  );
}

export function parsePage(value: string | undefined): number {
  const n = Number.parseInt(value ?? "1", 10);
  return Number.isFinite(n) && n > 0 ? Math.min(n, 10_000) : 1;
}
