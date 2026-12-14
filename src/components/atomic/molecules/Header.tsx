"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations, useLocale } from "next-intl";

import { ThemeToggle } from "../atoms/ThemeToggle";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { ScrollProgress } from "../effects/ScrollProgress";

export function Header() {
  const pathname = usePathname();
  const locale = useLocale();
  const t = useTranslations("nav");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [menuPath, setMenuPath] = useState(pathname);

  // Close the mobile menu when the route changes (React-recommended
  // "adjust state when props change" pattern — not an effect).
  if (menuPath !== pathname) {
    setMenuPath(pathname);
    if (mobileMenuOpen) {
      setMobileMenuOpen(false);
    }
  }

  const navItems = [
    { href: `/${locale}`, label: t("home"), exact: true },
    { href: `/${locale}/about`, label: t("about") },
    { href: `/${locale}/experience`, label: t("experience") },
    { href: `/${locale}/projects`, label: t("projects") },
    { href: `/${locale}/games`, label: t("games") },
    { href: `/${locale}/contact`, label: t("contact") },
    { href: `/${locale}/book`, label: t("book") },
    { href: `/${locale}/resume`, label: t("resume") },
  ];

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileMenuOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mobileMenuOpen]);

  const isActive = (href: string, exact?: boolean) => {
    if (exact) return pathname === href;
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const linkClass = (active: boolean) =>
    `relative rounded-xl px-3.5 py-2 text-sm font-medium transition-colors ${
      active
        ? "text-(--foreground)"
        : "text-(--foreground-muted) hover:text-(--foreground)"
    }`;

  return (
    <header className="sticky top-0 z-50 px-3 pt-3 sm:px-5">
      <div className="glass relative mx-auto max-w-6xl rounded-2xl shadow-[0_10px_40px_-20px_rgba(60,50,200,0.5)]">
        <nav className="flex items-center justify-between px-3 py-2.5 sm:px-4">
          <Link
            href={`/${locale}`}
            className="group flex items-center gap-3"
            aria-label="Bassir Pechaz"
          >
            <span
              className="font-display flex h-9 w-9 items-center justify-center rounded-xl text-sm font-bold text-white shadow-[0_6px_18px_-4px_rgba(124,79,240,0.8)] transition-transform duration-300 group-hover:rotate-6 group-hover:scale-105"
              style={{ background: "var(--grad-btn)" }}
              dir="ltr"
            >
              BP
            </span>
            <span className="font-display hidden text-base font-semibold tracking-tight text-(--foreground) sm:inline">
              Bassir Pechaz
            </span>
          </Link>

          <div className="hidden items-center gap-0.5 md:flex">
            {navItems.map((item) => {
              const active = isActive(item.href, item.exact);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={linkClass(active)}
                >
                  {item.label}
                  {active && (
                    <span
                      className="absolute inset-x-3 -bottom-0.5 h-0.5 rounded-full"
                      style={{ background: "var(--grad)" }}
                      aria-hidden
                    />
                  )}
                </Link>
              );
            })}
            <div className="ms-2 flex items-center gap-1 border-s border-(--border) ps-3">
              <LanguageSwitcher />
              <ThemeToggle />
            </div>
          </div>

          <div className="flex items-center gap-1 md:hidden">
            <LanguageSwitcher />
            <ThemeToggle />
            <button
              onClick={() => setMobileMenuOpen((open) => !open)}
              className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-(--foreground) transition-colors hover:bg-(--hover-bg)"
              aria-label="Toggle menu"
              aria-expanded={mobileMenuOpen}
              type="button"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                {mobileMenuOpen ? (
                  <>
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                  </>
                ) : (
                  <>
                    <line x1="3" y1="12" x2="21" y2="12" />
                    <line x1="3" y1="6" x2="21" y2="6" />
                    <line x1="3" y1="18" x2="21" y2="18" />
                  </>
                )}
              </svg>
            </button>
          </div>
        </nav>

        <div
          className={`border-t border-(--border) md:hidden ${
            mobileMenuOpen ? "block" : "hidden"
          }`}
        >
          <div className="space-y-1 p-2">
            {navItems.map((item) => {
              const active = isActive(item.href, item.exact);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`block rounded-xl px-4 py-3 text-base font-medium transition-colors ${
                    active
                      ? "bg-(--accent-primary-muted) text-(--accent-primary)"
                      : "text-(--foreground-muted) hover:bg-(--hover-bg) hover:text-(--foreground)"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </div>
        </div>
        <ScrollProgress />
      </div>
    </header>
  );
}
