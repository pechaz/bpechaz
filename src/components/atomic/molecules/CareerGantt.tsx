"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";

import { profile as baseProfile } from "@/config/profile";
import { useLocalizedProfile } from "@/lib/localizedProfile";
import { Reveal } from "../atoms/Reveal";

const START = 2011;
const END = 2027; // exclusive: the bar for "Present" fills through the current year
const SPAN = END - START;
const COLORS = [
  ["#22d3ee", "#6366f1"],
  ["#34d399", "#22d3ee"],
  ["#fbbf24", "#f97316"],
  ["#a78bfa", "#e879f9"],
  ["#f472b6", "#fb923c"],
  ["#60a5fa", "#818cf8"],
];

/** "2024 – 2026" → [2024, 2027)   "2018 – Present" → [2018, 2027)  (ends are inclusive years) */
function years(period: string): [number, number] {
  const nums = (period.match(/\d{4}/g) ?? []).map(Number);
  const from = nums[0] ?? START;
  const to = /present/i.test(period) ? END - 1 : (nums[1] ?? from);
  return [from, to + 1];
}

/** Whole career as a proportional Gantt chart, newest job on top. */
export function CareerGantt() {
  const t = useTranslations("home");
  const locale = useLocale();
  const localized = useLocalizedProfile();
  const ticks = [2011, 2014, 2017, 2020, 2023, 2026];

  return (
    <Reveal className="glass spot rounded-3xl p-5 sm:p-8">
      <div className="space-y-3">
        {localized.experience.map((job, i) => {
          const base = baseProfile.experience.find((e) => e.id === job.id)!;
          const [from, to] = years(base.period);
          const left = ((from - START) / SPAN) * 100;
          const width = ((to - from) / SPAN) * 100;
          const [c1, c2] = COLORS[i % COLORS.length];
          return (
            <div
              key={job.id}
              className="grid items-center gap-2 sm:grid-cols-[minmax(150px,200px)_1fr] sm:gap-6"
            >
              <Link
                href={`/${locale}/experience#${job.id}`}
                className="group min-w-0"
              >
                <p className="truncate font-display text-base font-semibold text-(--foreground) transition-colors group-hover:text-(--accent-primary)">
                  {job.company}
                  {base.current && (
                    <span className="dot-live ms-2 align-middle" aria-hidden />
                  )}
                </p>
                <p className="font-mono-x truncate text-[11px] text-(--foreground-subtle)">
                  {job.period}
                </p>
              </Link>
              <div
                dir="ltr"
                className="relative h-9 rounded-lg bg-(--tag-default-bg)"
              >
                <div
                  className="absolute inset-y-0"
                  style={{ left: `${left}%`, width: `${width}%` }}
                >
                  <div
                    className="grow-x h-full w-full rounded-lg shadow-[0_8px_24px_-8px_var(--c1)]"
                    style={
                      {
                        "--c1": c1,
                        "--d": `${i * 120}ms`,
                        background: `linear-gradient(90deg, ${c1}, ${c2})`,
                      } as React.CSSProperties
                    }
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-5 grid items-center gap-2 sm:grid-cols-[minmax(150px,200px)_1fr] sm:gap-6">
        <span className="hidden sm:block" />
        <div dir="ltr" className="relative h-5">
          {ticks.map((y) => (
            <span
              key={y}
              className="font-mono-x absolute -translate-x-1/2 text-[11px] text-(--foreground-subtle)"
              style={{ left: `${((y - START) / SPAN) * 100}%` }}
            >
              {y}
            </span>
          ))}
        </div>
      </div>
      <p className="mt-4 text-xs text-(--foreground-subtle)">
        {t("careerHint")}
      </p>
    </Reveal>
  );
}
