"use client";

import Image from "next/image";
import Link from "next/link";
import { useTranslations, useLocale } from "next-intl";

import { profile } from "@/config/profile";
import { useLocalizedProfile } from "@/lib/localizedProfile";
import { ButtonLink } from "@/components/atomic/atoms/Button";
import { SectionHeading } from "@/components/atomic/atoms/SectionHeading";
import { Tag } from "@/components/atomic/atoms/Tag";
import { Reveal } from "@/components/atomic/atoms/Reveal";
import { CountUp } from "@/components/atomic/atoms/CountUp";
import { RoleRotator } from "@/components/atomic/atoms/RoleRotator";
import { ParticleField } from "@/components/atomic/effects/ParticleField";
import { FeaturedProject } from "@/components/atomic/molecules/FeaturedProject";
import { CareerGantt } from "@/components/atomic/molecules/CareerGantt";
import { Marquee } from "@/components/atomic/molecules/Marquee";
import { GameCard } from "@/components/games/GameCard";
import { GAMES } from "@/config/games";

const ICONS: React.ReactNode[] = [
  <path key="0" d="M22 12h-4l-3 9L9 3l-3 9H2" />,
  <g key="1">
    <path d="m12 2 10 5-10 5L2 7z" />
    <path d="m2 17 10 5 10-5" />
    <path d="m2 12 10 5 10-5" />
  </g>,
  <g key="2">
    <rect x="5" y="2" width="14" height="20" rx="3" />
    <path d="M12 18h.01" />
  </g>,
  <g key="3">
    <path d="M6 3v12" />
    <circle cx="18" cy="6" r="3" />
    <circle cx="6" cy="18" r="3" />
    <path d="M18 9a9 9 0 0 1-9 9" />
  </g>,
  <g key="4">
    <path d="m12 14 4-4" />
    <path d="M3.34 19a10 10 0 1 1 17.32 0" />
  </g>,
  <g key="5">
    <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3" />
    <path d="M12 9v4" />
    <path d="M12 17h.01" />
  </g>,
];

const ACCENTS = [
  ["#22d3ee", "#6366f1"],
  ["#a78bfa", "#e879f9"],
  ["#34d399", "#22d3ee"],
  ["#fbbf24", "#f97316"],
  ["#60a5fa", "#a78bfa"],
  ["#f472b6", "#fb923c"],
];

const CHIPS = [
  { label: "React", pos: "-inset-s-3 top-10 sm:-inset-s-10", d: "0s", dot: "#22d3ee" },
  { label: "Kafka", pos: "-inset-e-2 top-24 sm:-inset-e-8", d: "-1.5s", dot: "#fb923c" },
  { label: "Kubernetes", pos: "-inset-s-2 bottom-36 sm:-inset-s-12", d: "-3s", dot: "#8b7bff" },
  { label: "Go", pos: "-inset-e-1 bottom-52 sm:-inset-e-4", d: "-4.5s", dot: "#34d399" },
];

export default function Home() {
  const t = useTranslations("home");
  const tAbout = useTranslations("about");
  const tp = useTranslations("profile");
  const tGames = useTranslations("games");
  const locale = useLocale();
  const localized = useLocalizedProfile();

  const featuredProjects = localized.projects
    .filter((p) => p.featured)
    .slice(0, 3);

  const current = localized.experience.find((e) => e.current);

  const marqueeA = [
    ...localized.technicalSkills.frontend,
    ...localized.technicalSkills.stateAndApis,
  ];
  const marqueeB = [
    ...localized.technicalSkills.backend,
    ...localized.technicalSkills.data,
    ...localized.technicalSkills.infra,
  ];

  const stackGroups = [
    { label: tAbout("frontend"), items: localized.technicalSkills.frontend, c: "#22d3ee" },
    { label: tAbout("backend"), items: localized.technicalSkills.backend, c: "#a78bfa" },
    { label: tAbout("data"), items: localized.technicalSkills.data, c: "#fbbf24" },
    { label: tAbout("infra"), items: localized.technicalSkills.infra, c: "#34d399" },
  ];

  const stats = [
    { value: 14, suffix: "+", label: t("statYears") },
    { value: localized.experience.length, suffix: "", label: t("statEmployers") },
    { value: localized.projects.length, suffix: "", label: t("statProjects") },
  ];

  return (
    <div className="flex flex-col">
      {/* ───────────────────────── HERO ───────────────────────── */}
      <section className="relative overflow-hidden">
        <ParticleField className="mask-[linear-gradient(to_bottom,#000_55%,transparent)]" />
        <div className="relative mx-auto grid w-full max-w-7xl items-center gap-14 px-4 pb-20 pt-14 sm:px-6 sm:pt-20 lg:grid-cols-[1.15fr_0.85fr] lg:gap-10 lg:px-8 lg:pb-28 lg:pt-24">
          <div className="flex flex-col">
            <div
              className="animate-fade-up glass mb-7 inline-flex w-fit items-center gap-2.5 rounded-full px-4 py-2 text-sm font-medium text-(--foreground-secondary)"
              style={{ "--d": "0ms" } as React.CSSProperties}
            >
              <span className="dot-live" aria-hidden />
              {t("availableWorldwide")}
            </div>

            <h1
              className="animate-fade-up font-display text-5xl font-bold leading-[1.02] tracking-tight sm:text-6xl lg:text-7xl xl:text-[5.5rem]"
              style={{ "--d": "100ms" } as React.CSSProperties}
            >
              <span className="text-gradient">{tp("name")}</span>
            </h1>

            <p
              className="animate-fade-up font-display mt-5 text-2xl font-semibold text-(--foreground) sm:text-3xl"
              style={{ "--d": "200ms" } as React.CSSProperties}
            >
              {t("title")}
            </p>

            <p
              className="animate-fade-up font-mono-x mt-4 min-h-7 text-base text-(--accent-cyan) sm:text-lg"
              style={{ "--d": "280ms" } as React.CSSProperties}
            >
              <span className="text-(--foreground-subtle)">{"// "}</span>
              <RoleRotator phrases={localized.coreCompetencies} />
            </p>

            <p
              className="animate-fade-up mt-6 max-w-2xl text-lg leading-relaxed text-(--foreground-muted)"
              style={{ "--d": "360ms" } as React.CSSProperties}
            >
              {t("subtitle")}
            </p>

            <div
              className="animate-fade-up mt-9 flex flex-col gap-3 sm:flex-row sm:flex-wrap"
              style={{ "--d": "460ms" } as React.CSSProperties}
            >
              <ButtonLink href={`/${locale}/projects`}>
                {t("viewProjects")}
                <span className="inline-block rtl:rotate-180" aria-hidden>
                  →
                </span>
              </ButtonLink>
              <ButtonLink href={`/${locale}/contact`} variant="secondary">
                {t("contact")}
              </ButtonLink>
              <ButtonLink href="/resume.pdf" variant="ghost" external>
                {t("downloadResume")}
                <span aria-hidden>↓</span>
              </ButtonLink>
            </div>

            <dl
              className="animate-fade-up mt-12 grid max-w-xl grid-cols-3 gap-3"
              style={{ "--d": "560ms" } as React.CSSProperties}
            >
              {stats.map((s) => (
                <div key={s.label} className="glass flex flex-col rounded-2xl px-4 py-4">
                  <dt className="order-2 mt-1 text-xs leading-snug text-(--foreground-subtle)">
                    {s.label}
                  </dt>
                  <dd className="font-display text-3xl font-bold text-(--foreground) sm:text-4xl">
                    <CountUp value={s.value} suffix={s.suffix} />
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          {/* Portrait */}
          <div
            className="animate-fade-up relative mx-auto w-full max-w-sm lg:max-w-md"
            style={{ "--d": "300ms" } as React.CSSProperties}
          >
            <div
              className="absolute -inset-10 rounded-full opacity-60 blur-3xl"
              style={{
                background:
                  "radial-gradient(closest-side, var(--glow-b), transparent)",
              }}
              aria-hidden
            />
            <div data-tilt="5" className="relative">
              <div className="ring-conic rounded-4xl p-0.75 shadow-(--shadow-md)">
                <div className="relative aspect-4/5 overflow-hidden rounded-[calc(2rem-3px)] bg-(--background-secondary)">
                  <Image
                    src="/images/profile.webp"
                    alt={tp("name")}
                    fill
                    sizes="(min-width: 1024px) 28rem, 90vw"
                    className="object-cover"
                    priority
                  />
                  <div
                    className="absolute inset-0"
                    style={{
                      background:
                        "linear-gradient(to top, rgba(5,6,15,0.78), transparent 45%)",
                    }}
                    aria-hidden
                  />
                </div>
              </div>

              {CHIPS.map((c) => (
                <span
                  key={c.label}
                  className={`float-y glass absolute ${c.pos} flex items-center gap-2 rounded-full px-3.5 py-2 text-xs font-semibold text-(--foreground) shadow-lg`}
                  style={{ "--d": c.d } as React.CSSProperties}
                  dir="ltr"
                  aria-hidden
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ background: c.dot, boxShadow: `0 0 10px ${c.dot}` }}
                  />
                  {c.label}
                </span>
              ))}

              {current && (
                <div className="glass absolute inset-x-4 -bottom-6 rounded-2xl p-4 shadow-xl sm:inset-x-6">
                  <p className="font-mono-x flex items-center gap-2 text-[11px] uppercase tracking-[0.18em] text-(--foreground-subtle)">
                    <span className="dot-live" aria-hidden />
                    {t("currentlyAt")}
                  </p>
                  <p className="font-display mt-1.5 text-lg font-semibold text-(--foreground)">
                    {current.company}
                  </p>
                  <p className="text-sm text-(--foreground-muted)">
                    {current.role}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ───────────────────── SKILL TICKER ───────────────────── */}
      <section className="space-y-3 py-6" aria-label={t("technicalSkills")}>
        <Marquee items={marqueeA} />
        <Marquee items={marqueeB} reverse />
      </section>

      {/* ──────────────────── COMPETENCIES ──────────────────── */}
      <section className="mx-auto w-full max-w-7xl px-4 pb-8 pt-24 sm:px-6 lg:px-8">
        <Reveal>
          <SectionHeading
            eyebrow={t("eyebrowExpertise")}
            title={t("coreCompetencies")}
            subtitle={t("coreCompetenciesSubtitle")}
          />
        </Reveal>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {localized.coreCompetencies.map((competency, i) => {
            const [c1, c2] = ACCENTS[i % ACCENTS.length];
            return (
              <Reveal key={competency} delay={(i % 3) * 90}>
                <div className="spot glass group h-full rounded-2xl p-6 transition-transform duration-300 hover:-translate-y-1">
                  <div className="mb-8 flex items-start justify-between">
                    <span
                      className="flex h-12 w-12 items-center justify-center rounded-xl text-white"
                      style={{
                        background: `linear-gradient(135deg, ${c1}, ${c2})`,
                        boxShadow: `0 12px 28px -10px ${c1}`,
                      }}
                    >
                      <svg
                        width="22"
                        height="22"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden
                      >
                        {ICONS[i % ICONS.length]}
                      </svg>
                    </span>
                    <span className="font-mono-x text-sm text-(--foreground-subtle)">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                  </div>
                  <h3 className="font-display text-xl font-semibold text-(--foreground)">
                    {competency}
                  </h3>
                </div>
              </Reveal>
            );
          })}
        </div>
      </section>

      {/* ──────────────────── SELECTED WORK ──────────────────── */}
      <section className="mx-auto w-full max-w-7xl px-4 pb-8 pt-24 sm:px-6 lg:px-8">
        <Reveal>
          <SectionHeading
            eyebrow={t("eyebrowWork")}
            title={t("selectedWork")}
            subtitle={t("selectedWorkSubtitle")}
          />
        </Reveal>
        <div className="space-y-8">
          {featuredProjects.map((project, i) => (
            <FeaturedProject key={project.id} project={project} index={i} />
          ))}
        </div>
        <Reveal className="mt-12 text-center">
          <ButtonLink href={`/${locale}/projects`} variant="secondary">
            {t("viewAllProjects")}
            <span className="inline-block rtl:rotate-180" aria-hidden>
              →
            </span>
          </ButtonLink>
        </Reveal>
      </section>

      {/* ──────────────────── WORK HISTORY ──────────────────── */}
      <section className="mx-auto w-full max-w-7xl px-4 pb-8 pt-24 sm:px-6 lg:px-8">
        <Reveal>
          <SectionHeading
            eyebrow={t("eyebrowCareer")}
            title={t("careerTitle")}
            subtitle={t("careerSubtitle")}
          />
        </Reveal>
        <CareerGantt />
        <Reveal className="mt-8 text-center">
          <ButtonLink href={`/${locale}/experience`}>
            {t("viewExperience")}
            <span className="inline-block rtl:rotate-180" aria-hidden>
              →
            </span>
          </ButtonLink>
        </Reveal>
      </section>

      {/* ───────────────────────── STACK ───────────────────────── */}
      <section className="mx-auto w-full max-w-7xl px-4 pb-8 pt-24 sm:px-6 lg:px-8">
        <Reveal>
          <SectionHeading
            eyebrow={t("eyebrowStack")}
            title={t("stackTitle")}
            subtitle={t("stackSubtitle")}
          />
        </Reveal>
        <div className="grid gap-4 md:grid-cols-2">
          {stackGroups.map((g, i) => (
            <Reveal key={g.label} delay={(i % 2) * 90}>
              <div className="spot glass h-full rounded-2xl p-6">
                <h3 className="font-display mb-4 flex items-center gap-3 text-lg font-semibold text-(--foreground)">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ background: g.c, boxShadow: `0 0 14px ${g.c}` }}
                    aria-hidden
                  />
                  {g.label}
                </h3>
                <div className="flex flex-wrap gap-2">
                  {g.items.map((s) => (
                    <Tag key={s}>{s}</Tag>
                  ))}
                </div>
              </div>
            </Reveal>
          ))}
        </div>
        <Reveal className="mt-8">
          <Link
            href={`/${locale}/about`}
            className="inline-flex items-center gap-2 text-base font-semibold text-(--accent-primary) transition-all hover:gap-3 hover:text-(--accent-primary-hover)"
          >
            {t("viewAllSkills")}
            <span className="inline-block rtl:rotate-180" aria-hidden>
              →
            </span>
          </Link>
        </Reveal>
      </section>

      {/* ───────────────────────── PLAY ───────────────────────── */}
      <section className="mx-auto w-full max-w-7xl px-4 pb-8 pt-24 sm:px-6 lg:px-8">
        <Reveal>
          <SectionHeading
            eyebrow={tGames("home.eyebrow")}
            title={tGames("home.title")}
            subtitle={tGames("home.subtitle")}
          />
        </Reveal>
        <div className="grid gap-6 md:grid-cols-3">
          {GAMES.map((game, i) => (
            <Reveal key={game.slug} delay={i * 90}>
              <GameCard game={game} compact />
            </Reveal>
          ))}
        </div>
        <Reveal className="mt-8">
          <Link
            href={`/${locale}/games`}
            className="inline-flex items-center gap-2 text-base font-semibold text-(--accent-primary) transition-all hover:gap-3 hover:text-(--accent-primary-hover)"
          >
            {tGames("home.cta")}
            <span className="inline-block rtl:rotate-180" aria-hidden>
              →
            </span>
          </Link>
        </Reveal>
      </section>

      {/* ───────────────────────── CTA ───────────────────────── */}
      <section className="mx-auto w-full max-w-7xl px-4 pb-4 pt-24 sm:px-6 lg:px-8">
        <Reveal>
          <div className="relative overflow-hidden rounded-4xl p-[1.5px]">
            <div className="ring-conic absolute inset-0 opacity-70" aria-hidden />
            <div className="relative overflow-hidden rounded-[calc(2rem-1.5px)] bg-(--background-secondary) px-6 py-16 text-center sm:px-12 sm:py-20">
              <div
                className="absolute inset-0 opacity-70"
                style={{
                  background:
                    "radial-gradient(60% 80% at 20% 0%, var(--glow-a), transparent), radial-gradient(60% 80% at 85% 100%, var(--glow-c), transparent), radial-gradient(50% 70% at 60% 30%, var(--glow-b), transparent)",
                }}
                aria-hidden
              />
              <div className="relative">
                <h2 className="font-display mx-auto max-w-3xl text-4xl font-bold tracking-tight text-(--foreground) sm:text-5xl lg:text-6xl">
                  <span className="text-gradient">{t("letsWorkTogether")}</span>
                </h2>
                <p className="mx-auto mt-5 max-w-2xl text-lg leading-relaxed text-(--foreground-muted)">
                  {t("letsWorkTogetherSubtitle")}
                </p>
                <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
                  <ButtonLink href={`/${locale}/contact`}>
                    {t("getInTouch")}
                    <span className="inline-block rtl:rotate-180" aria-hidden>
                      →
                    </span>
                  </ButtonLink>
                  <ButtonLink
                    href={`mailto:${profile.email}`}
                    variant="secondary"
                  >
                    {t("emailMe")}
                  </ButtonLink>
                </div>
              </div>
            </div>
          </div>
        </Reveal>
      </section>
    </div>
  );
}
