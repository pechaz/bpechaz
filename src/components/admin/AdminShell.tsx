"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";

import { logoutAction } from "@/actions/auth";
import { ThemeToggle } from "@/components/atomic/atoms/ThemeToggle";
import { can, type Permission } from "@/lib/auth/permissions";
import type { UserRole } from "@/db/schema";

import { Icon, type IconName } from "./icons";
import { Avatar, Badge, cx } from "./ui";

type Counts = { newMessages: number; pendingMeetings: number };

type NavItem = {
  href: string;
  label: string;
  icon: IconName;
  permission?: Permission;
  badge?: (c: Counts) => number;
  exact?: boolean;
};

const NAV: { heading: string; items: NavItem[] }[] = [
  {
    heading: "Overview",
    items: [{ href: "/admin", label: "Dashboard", icon: "dashboard", exact: true }],
  },
  {
    heading: "Inbox",
    items: [
      {
        href: "/admin/messages",
        label: "Messages",
        icon: "mail",
        permission: "messages:read",
        badge: (c) => c.newMessages,
      },
      {
        href: "/admin/meetings",
        label: "Meetings",
        icon: "calendar",
        permission: "meetings:read",
        badge: (c) => c.pendingMeetings,
      },
    ],
  },
  {
    heading: "Schedule",
    items: [
      {
        href: "/admin/availability",
        label: "Availability",
        icon: "clock",
        permission: "availability:manage",
      },
    ],
  },
  {
    heading: "System",
    items: [
      { href: "/admin/users", label: "Users", icon: "users", permission: "users:manage" },
      {
        href: "/admin/settings",
        label: "Integrations",
        icon: "sliders",
        permission: "integrations:manage",
      },
      { href: "/admin/account", label: "Account", icon: "user" },
    ],
  },
];

const ROLE_TONE = { owner: "violet", admin: "primary", viewer: "neutral" } as const;

export function AdminShell({
  user,
  counts,
  locked,
  children,
}: {
  user: { name: string; email: string; role: UserRole };
  counts: Counts;
  locked: boolean;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [openPath, setOpenPath] = useState(pathname);

  if (openPath !== pathname) {
    setOpenPath(pathname);
    if (open) setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const isActive = (item: NavItem) =>
    item.exact
      ? pathname === item.href
      : pathname === item.href || pathname.startsWith(`${item.href}/`);

  const sidebar = (
    <div className="flex h-full flex-col">
      <Link href="/admin" className="group flex items-center gap-3 px-5 pb-6 pt-6">
        <span
          className="font-display flex h-10 w-10 items-center justify-center rounded-xl text-sm font-bold text-white shadow-[0_6px_18px_-4px_rgba(124,79,240,0.8)] transition-transform duration-300 group-hover:rotate-6"
          style={{ background: "var(--grad-btn)" }}
        >
          BP
        </span>
        <span className="leading-tight">
          <span className="font-display block text-[15px] font-semibold text-(--foreground)">
            Console
          </span>
          <span className="font-mono-x block text-[10px] uppercase tracking-[0.2em] text-(--foreground-subtle)">
            bpechaz.ir
          </span>
        </span>
      </Link>

      <nav className="flex-1 space-y-6 overflow-y-auto px-3 pb-4" aria-label="Admin">
        {NAV.map((group) => {
          const items = group.items.filter(
            (i) => !i.permission || can(user.role, i.permission)
          );
          if (items.length === 0 || (locked && group.heading !== "System")) return null;
          return (
            <div key={group.heading}>
              <p className="font-mono-x px-3 pb-2 text-[10px] font-medium uppercase tracking-[0.22em] text-(--foreground-subtle)">
                {group.heading}
              </p>
              <ul className="space-y-0.5">
                {items
                  .filter((i) => !locked || i.href === "/admin/account")
                  .map((item) => {
                    const active = isActive(item);
                    const badge = item.badge?.(counts) ?? 0;
                    return (
                      <li key={item.href}>
                        <Link
                          href={item.href}
                          aria-current={active ? "page" : undefined}
                          className={cx(
                            "group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                            active
                              ? "bg-(--accent-primary-muted) text-(--foreground)"
                              : "text-(--foreground-muted) hover:bg-(--hover-bg) hover:text-(--foreground)"
                          )}
                        >
                          {active && (
                            <span
                              className="absolute inset-y-2 start-0 w-0.5 rounded-full"
                              style={{ background: "var(--grad)" }}
                            />
                          )}
                          <Icon
                            name={item.icon}
                            className={active ? "text-(--accent-primary)" : ""}
                          />
                          <span className="flex-1">{item.label}</span>
                          {badge > 0 && (
                            <span
                              className="font-mono-x min-w-5 rounded-full px-1.5 py-0.5 text-center text-[10px] font-semibold text-white"
                              style={{ background: "var(--grad-btn)" }}
                            >
                              {badge > 99 ? "99+" : badge}
                            </span>
                          )}
                        </Link>
                      </li>
                    );
                  })}
              </ul>
            </div>
          );
        })}
      </nav>

      <div className="border-t border-(--border) p-3">
        <div className="flex items-center gap-3 rounded-xl p-2">
          <Avatar name={user.name} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-(--foreground)">
              {user.name}
            </p>
            <div className="mt-0.5">
              <Badge tone={ROLE_TONE[user.role]}>{user.role}</Badge>
            </div>
          </div>
          <form action={logoutAction}>
            <button
              type="submit"
              className="flex h-9 w-9 items-center justify-center rounded-lg text-(--foreground-muted) transition-colors hover:bg-(--hover-bg) hover:text-(--danger-text)"
              aria-label="Sign out"
              title="Sign out"
            >
              <Icon name="logout" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );

  return (
    <div className="lg:grid lg:grid-cols-[272px_minmax(0,1fr)]">
      {/* Desktop sidebar */}
      <aside className="glass sticky top-0 hidden h-screen border-e border-(--border) lg:block">
        {sidebar}
      </aside>

      {/* Mobile drawer */}
      {open && (
        <div className="fixed inset-0 z-60 lg:hidden">
          <button
            type="button"
            aria-label="Close menu"
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setOpen(false)}
          />
          <aside className="glass animate-fade-up absolute inset-y-0 start-0 w-72 max-w-[85vw] bg-(--background-secondary)">
            {sidebar}
          </aside>
        </div>
      )}

      <div className="min-w-0">
        <header className="glass sticky top-0 z-40 flex items-center justify-between gap-3 border-b border-(--border) px-4 py-2.5 sm:px-8">
          <button
            type="button"
            className="flex h-10 w-10 items-center justify-center rounded-lg text-(--foreground) hover:bg-(--hover-bg) lg:hidden"
            onClick={() => setOpen(true)}
            aria-label="Open menu"
            aria-expanded={open}
          >
            <Icon name="menu" size={20} />
          </button>
          <p className="font-mono-x hidden items-center gap-2 text-[11px] uppercase tracking-[0.18em] text-(--foreground-subtle) sm:flex">
            <span className="dot-live" /> Live
            <span className="text-(--border-hover)">/</span>
            {pathname.replace(/^\/admin\/?/, "").split("/")[0] || "dashboard"}
          </p>
          <div className="ms-auto flex items-center gap-1">
            <a
              href="/en"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-(--foreground-muted) transition-colors hover:bg-(--hover-bg) hover:text-(--foreground)"
            >
              View site <Icon name="external" size={14} />
            </a>
            <ThemeToggle />
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-8 sm:py-10">
          {children}
        </main>
      </div>
    </div>
  );
}
