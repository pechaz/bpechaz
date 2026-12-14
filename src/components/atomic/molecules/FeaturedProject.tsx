"use client";

import { useTranslations } from "next-intl";

import { Project } from "@/config/profile";
import { Tag } from "../atoms/Tag";
import { Reveal } from "../atoms/Reveal";
import { ProjectVisual, paletteFor } from "./ProjectVisual";

interface FeaturedProjectProps {
  project: Project;
  index: number;
}

/** Large alternating showcase row used for the homepage "Selected Work". */
export function FeaturedProject({ project, index }: FeaturedProjectProps) {
  const t = useTranslations("projects");
  const p = paletteFor(project.id);
  const reverse = index % 2 === 1;

  return (
    <Reveal>
      <article
        data-tilt="1.6"
        className={`spot glass grid items-center gap-8 rounded-3xl p-4 shadow-(--shadow-sm) transition-shadow duration-500 hover:shadow-(--shadow-md) sm:p-6 lg:grid-cols-[1.15fr_1fr] lg:gap-12 lg:p-8 ${
          reverse ? "lg:[&>*:first-child]:order-2" : ""
        }`}
      >
        <ProjectVisual
          id={project.id}
          name={project.name}
          className="aspect-video w-full lg:aspect-5/3"
        />
        <div className="px-1 pb-2 lg:px-0 lg:pb-0">
          <div className="mb-4 flex items-center gap-4">
            <span
              className="font-display text-5xl font-bold leading-none tabular-nums"
              style={{
                backgroundImage: `linear-gradient(135deg, ${p.a}, ${p.b})`,
                WebkitBackgroundClip: "text",
                backgroundClip: "text",
                color: "transparent",
              }}
            >
              {String(index + 1).padStart(2, "0")}
            </span>
            <span className="h-px flex-1" style={{ background: `linear-gradient(90deg, ${p.a}88, transparent)` }} />
          </div>
          <h3 className="font-display text-3xl font-bold tracking-tight text-(--foreground) sm:text-4xl">
            {project.name}
          </h3>
          {(project.company || project.period) && (
            <p className="font-mono-x mt-2 text-xs uppercase tracking-[0.18em] text-(--foreground-subtle)">
              {[project.company, project.period].filter(Boolean).join(" · ")}
            </p>
          )}
          <p className="mt-5 text-lg leading-relaxed text-(--foreground-muted)">
            {project.description}
          </p>
          <div className="mt-6 flex flex-wrap gap-2">
            {project.technologies.map((tech) => (
              <Tag key={tech} variant="default">
                {tech}
              </Tag>
            ))}
          </div>
          {project.url && (
            <a
              href={project.url}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-7 inline-flex items-center gap-2 text-sm font-semibold text-(--accent-primary) transition-all hover:gap-3 hover:text-(--accent-primary-hover)"
            >
              {t("viewSite")}
              <span className="inline-block rtl:rotate-180" aria-hidden>
                →
              </span>
            </a>
          )}
        </div>
      </article>
    </Reveal>
  );
}
