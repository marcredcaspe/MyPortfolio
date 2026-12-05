import { useState } from "react";
import { LuArrowUpRight, LuStar } from "react-icons/lu";
import { SiGithub } from "react-icons/si";
import type { ProjectItem, SectionOf } from "../schema/portfolio";
import { formatDate } from "../lib/sections";
import { cn } from "../lib/cn";
import { SectionShell } from "../components/SectionShell";
import { ItemList, useEditor } from "../components/editor-slot";
import { VideoPreview } from "../components/VideoPreview";
import { VideoModal } from "../components/VideoModal";
import { ExternalLink } from "../components/ui";

export function ProjectsSection({ section, index }: { section: SectionOf<"projects">; index: number }) {
  return (
    <SectionShell section={section} index={index}>
      <ItemList
        sectionId={section.id}
        items={section.items}
        layout="grid"
        as="ul"
        className="grid gap-6 md:grid-cols-2"
        itemClassName={(p) => cn("h-full", p.featured && "md:col-span-2")}
        renderItem={(p) => <ProjectCard project={p} />}
      />
    </SectionShell>
  );
}

/** Video preview → "View on GitHub" bar directly below it → details. Featured projects go side by side on large screens. */
export function ProjectCard({ project }: { project: ProjectItem }) {
  const [open, setOpen] = useState(false);
  const editor = useEditor();
  const tech = project.tech.filter((t) => t.trim());
  const hasActions = Boolean(project.repoUrl || project.demoUrl || editor);

  return (
    <article
      className={cn(
        "glass lift spotlight group relative h-full overflow-hidden rounded-3xl",
        project.featured ? "flex flex-col lg:grid lg:grid-cols-[1.35fr_1fr]" : "flex flex-col",
      )}
    >
      <div className="flex flex-col">
        <VideoPreview project={project} onOpen={() => setOpen(true)} />
        {hasActions && (
          <div className="flex flex-wrap items-center gap-2 border-b border-line px-4 py-3 sm:px-5">
            {project.repoUrl ? (
              <ExternalLink href={project.repoUrl} className="btn btn-primary btn-sm">
                <SiGithub className="size-4" aria-hidden="true" />
                View on GitHub
              </ExternalLink>
            ) : (
              editor && <span className="text-sm text-muted">No GitHub link yet</span>
            )}
            {project.demoUrl && (
              <ExternalLink href={project.demoUrl} className="btn btn-glass btn-sm">
                Live demo
                <LuArrowUpRight className="size-4" aria-hidden="true" />
              </ExternalLink>
            )}
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-3 p-5 sm:p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <h3 className="text-xl font-semibold">{project.title || "Untitled project"}</h3>
          {project.date && <span className="font-mono text-xs text-muted">{formatDate(project.date)}</span>}
        </div>
        {project.role && <p className="text-sm font-medium text-accent-text">{project.role}</p>}
        {project.description && <p className="text-muted">{project.description}</p>}
        {tech.length > 0 && (
          <ul aria-label="Tech stack" className="mt-auto flex flex-wrap gap-2 pt-2">
            {tech.map((t) => (
              <li key={t} className="chip">
                {t}
              </li>
            ))}
          </ul>
        )}
      </div>

      {project.featured && (
        <span className="absolute top-3 left-3 z-[1] inline-flex items-center gap-1 rounded-full bg-gradient-accent px-2.5 py-1 text-xs font-semibold text-white shadow-lg">
          <LuStar className="size-3.5" aria-hidden="true" />
          Featured
        </span>
      )}

      <VideoModal open={open} onClose={() => setOpen(false)} project={project} />
    </article>
  );
}
