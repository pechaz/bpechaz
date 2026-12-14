"use client";

import Link from "next/link";
import { useTranslations, useLocale } from "next-intl";

import { profile } from "@/config/profile";

export function Footer() {
  const t = useTranslations("footer");
  const tNav = useTranslations("nav");
  const tp = useTranslations("profile");
  const locale = useLocale();
  const currentYear = new Date().getFullYear();

  const linkClass =
    "text-sm text-(--foreground-muted) transition-colors hover:text-(--accent-primary)";

  return (
    <footer className="relative mt-24">
      <div
        className="h-px w-full"
        style={{
          background:
            "linear-gradient(90deg, transparent, var(--accent-cyan), var(--accent-violet), var(--accent-pink), transparent)",
          opacity: 0.6,
        }}
        aria-hidden
      />
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <div className="flex items-center gap-3">
              <span
                className="font-display flex h-10 w-10 items-center justify-center rounded-xl text-sm font-bold text-white"
                style={{ background: "var(--grad-btn)" }}
                dir="ltr"
              >
                BP
              </span>
              <h3 className="font-display text-xl font-semibold text-(--foreground)">
                {tp("name")}
              </h3>
            </div>
            <p className="mt-4 text-sm text-(--foreground-muted)">
              {tp("title")}
            </p>
            <p className="mt-2 flex items-center gap-2 text-sm text-(--foreground-subtle)">
              <span className="dot-live" aria-hidden />
              {tp("location")}
            </p>
          </div>

          <div>
            <h3 className="font-mono-x mb-4 text-xs font-medium uppercase tracking-[0.2em] text-(--foreground-subtle)">
              {t("quickLinks")}
            </h3>
            <ul className="space-y-2.5">
              {[
                { href: `/${locale}/about`, label: tNav("about") },
                { href: `/${locale}/experience`, label: tNav("experience") },
                { href: `/${locale}/projects`, label: tNav("projects") },
                { href: `/${locale}/games`, label: tNav("games") },
                { href: `/${locale}/contact`, label: tNav("contact") },
                { href: `/${locale}/resume`, label: tNav("resume") },
              ].map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className={linkClass}>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="font-mono-x mb-4 text-xs font-medium uppercase tracking-[0.2em] text-(--foreground-subtle)">
              {t("connect")}
            </h3>
            <ul className="space-y-2.5">
              {profile.socialLinks.map((link) => (
                <li key={link.name}>
                  <a
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={linkClass}
                  >
                    {link.name}
                  </a>
                </li>
              ))}
              <li>
                <a href={`mailto:${profile.email}`} className={linkClass}>
                  {t("email")}
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 border-t border-(--border) pt-6">
          <p className="text-center text-sm text-(--foreground-subtle)">
            © {currentYear} {tp("name")}. {t("rights")}
          </p>
        </div>
      </div>
    </footer>
  );
}
