"use client";

import { useTranslations } from "next-intl";

import { Project } from "@/config/profile";
import { Tag } from "../atoms/Tag";
import { ProjectVisual } from "./ProjectVisual";

interface ProjectCardProps {
  project: Project;
}

export function ProjectCard({ project }: ProjectCardProps) {
  const t = useTranslations("projects");

  return (
    <article
      data-tilt="2.5"
      className="spot glass group flex h-full flex-col rounded-2xl p-3 shadow-(--shadow-sm) transition-shadow duration-300 hover:shadow-(--shadow-md)"
    >
      <ProjectVisual
        id={project.id}
        name={project.name}
        className="aspect-5/3 w-full"
      />
      <div className="flex flex-1 flex-col px-3 pb-3 pt-5">
        <div className="mb-3 flex items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <h3 className="font-display text-xl font-semibold text-(--foreground)">
              {project.name}
            </h3>
            {(project.company || project.period) && (
              <p className="font-mono-x mt-1 text-xs text-(--foreground-subtle)">
                {[project.company, project.period].filter(Boolean).join(" · ")}
              </p>
            )}
          </div>
          {project.featured && (
            <span className="shrink-0 rounded-full border border-[color-mix(in_srgb,var(--accent-primary)_35%,transparent)] bg-(--accent-primary-muted) px-2.5 py-1 text-xs font-semibold text-(--accent-primary)">
              ★ {t("featured")}
            </span>
          )}
        </div>
        <p className="mb-5 flex-1 leading-relaxed text-(--foreground-muted)">
          {project.description}
        </p>
        <div className="flex flex-wrap gap-2">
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
            className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-(--accent-primary) transition-all hover:gap-2.5 hover:text-(--accent-primary-hover)"
          >
            {t("viewSite")}
            <span className="inline-block rtl:rotate-180" aria-hidden>
              →
            </span>
          </a>
        )}
      </div>
    </article>
  );
}
