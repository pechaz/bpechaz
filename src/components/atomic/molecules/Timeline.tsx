"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";

import { ExperienceItem } from "@/config/profile";
import { Tag } from "../atoms/Tag";
import { Reveal } from "../atoms/Reveal";

interface TimelineProps {
  items: ExperienceItem[];
}

const COLORS = [
  ["#22d3ee", "#6366f1"],
  ["#34d399", "#22d3ee"],
  ["#fbbf24", "#f97316"],
  ["#a78bfa", "#e879f9"],
  ["#f472b6", "#fb923c"],
  ["#60a5fa", "#818cf8"],
  ["#a3e635", "#22d3ee"],
];

const COLLAPSED_BULLETS = 4;

function Job({ item, index }: { item: ExperienceItem; index: number }) {
  const t = useTranslations("experience");
  const [open, setOpen] = useState(false);
  const [c1, c2] = COLORS[index % COLORS.length];
  const long = item.description.length > COLLAPSED_BULLETS;
  const bullets =
    open || !long
      ? item.description
      : item.description.slice(0, COLLAPSED_BULLETS);

  return (
    <Reveal className="relative ps-12 sm:ps-16" delay={60}>
      <span
        className="absolute inset-s-1.75 top-7 flex h-5 w-5 items-center justify-center rounded-full sm:inset-s-3.75"
        style={{ background: `linear-gradient(135deg, ${c1}, ${c2})` }}
        aria-hidden
      >
        <span className="h-2 w-2 rounded-full bg-(--background)" />
        {item.current && (
          <span
            className="absolute inset-0 animate-ping rounded-full"
            style={{ background: c1, opacity: 0.55 }}
          />
        )}
      </span>

      <article
        id={item.id}
        className="spot glass scroll-mt-28 rounded-2xl p-5 shadow-(--shadow-sm) transition-shadow duration-300 hover:shadow-(--shadow-md) sm:p-7"
      >
        <header className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex min-w-0 items-start gap-4">
            <span
              className="font-display flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-lg font-bold text-white shadow-lg"
              style={{
                background: `linear-gradient(135deg, ${c1}, ${c2})`,
                boxShadow: `0 10px 26px -10px ${c1}`,
              }}
              dir="ltr"
              aria-hidden
            >
              {item.company.trim().charAt(0).toUpperCase()}
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <h3 className="font-display text-2xl font-bold tracking-tight text-(--foreground)">
                  {item.company}
                </h3>
                {item.current && (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[color-mix(in_srgb,var(--accent-green)_40%,transparent)] bg-[color-mix(in_srgb,var(--accent-green)_14%,transparent)] px-2.5 py-0.5 text-xs font-semibold text-(--success-text)">
                    <span className="dot-live h-1.5! w-1.5!" aria-hidden />
                    {t("current")}
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-base font-medium text-(--foreground-secondary)">
                {item.role}
              </p>
            </div>
          </div>
          <p className="font-mono-x shrink-0 text-xs leading-6 text-(--foreground-subtle) sm:text-end">
            <span className="rounded-md bg-(--tag-default-bg) px-2 py-1 text-(--foreground-secondary)">
              {item.period}
            </span>
            <br className="hidden sm:block" />
            <span className="ms-2 sm:ms-0">{item.location}</span>
          </p>
        </header>

        <ul className="mb-5 space-y-3">
          {bullets.map((desc, idx) => (
            <li
              key={idx}
              className="relative ps-5 leading-relaxed text-(--foreground-muted)"
            >
              <span
                className="absolute inset-s-0 top-[0.62em] h-1.5 w-1.5 rotate-45 rounded-xs"
                style={{ background: `linear-gradient(135deg, ${c1}, ${c2})` }}
                aria-hidden
              />
              {desc}
            </li>
          ))}
        </ul>

        {long && (
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="mb-5 inline-flex items-center gap-1.5 text-sm font-semibold text-(--accent-primary) transition-colors hover:text-(--accent-primary-hover)"
            aria-expanded={open}
          >
            {open ? t("showLess") : t("showMore")}
            <span
              className={`inline-block transition-transform ${open ? "rotate-180" : ""}`}
              aria-hidden
            >
              ↓
            </span>
          </button>
        )}

        <div className="flex flex-wrap gap-2">
          {item.technologies.map((tech) => (
            <Tag key={tech} variant="default">
              {tech}
            </Tag>
          ))}
        </div>
      </article>
    </Reveal>
  );
}

export function Timeline({ items }: TimelineProps) {
  return (
    <div className="relative">
      <div
        className="line-flow absolute inset-s-4 top-4 bottom-4 w-0.5 rounded-full sm:inset-s-6"
        aria-hidden
      />
      <div className="space-y-8">
        {items.map((item, i) => (
          <Job key={item.id} item={item} index={i} />
        ))}
      </div>
    </div>
  );
}
