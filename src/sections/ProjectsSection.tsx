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
import { ProjectModal } from "../components/ProjectModal";
import { ClampedText } from "../components/ClampedText";
import { ExternalLink } from "../components/ui";

export function ProjectsSection({ section, index }: { section: SectionOf<"projects">; index: number }) {
  return (
    <SectionShell section={section} index={index}>
      <ItemList
        sectionId={section.id}
        items={section.items}
        layout="grid"
        as="ul"
        className="grid gap-7 md:grid-cols-2 xl:grid-cols-3"
        itemClassName={(p) => cn("h-full", p.featured && "md:col-span-2")}
        renderItem={(p) => <ProjectCard project={p} />}
      />
    </SectionShell>
  );
}

/** How many tech chips a card shows before "+N more". */
const CARD_TECH = 4;

/**
 * Video preview → "View on GitHub" bar → details. Text is cut to a fixed size so every card has the
 * same shape; "Read full…" opens the whole project in a pop-up. Featured projects take two columns.
 * The card tips back in 3D on hover with a hard red-black shadow. Clicking anywhere on the
 * card (except its buttons and links) expands it into the full project pop-up; keyboard
 * users get the same through the title, which is a button.
 */

/** Clicks on these inside a card keep their own job instead of expanding the card. */
const OWN_CLICK = "a, button, input, textarea, select, label, video, iframe, [role='button'], [data-no-expand]";
export function ProjectCard({ project }: { project: ProjectItem }) {
  const [open, setOpen] = useState(false);
  const [details, setDetails] = useState(false);
  const editor = useEditor();
  const tech = project.tech.filter((t) => t.trim());
  const shownTech = tech.slice(0, CARD_TECH);
  const hiddenTech = tech.length - shownTech.length;
  const title = project.title || "Untitled project";
  const hasActions = Boolean(project.repoUrl || project.demoUrl || editor);

  return (
    <article
      onClick={(e) => {
        const target = e.target as HTMLElement;
        if (target.closest(OWN_CLICK)) return;
        if (window.getSelection()?.toString()) return; // they were selecting text
        setDetails(true);
      }}
      className={cn(
        "tilt group relative h-full cursor-pointer overflow-hidden border border-line bg-panel",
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
              editor && <span className="font-mono text-xs text-muted">No GitHub link yet</span>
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
          <h3 className="min-w-0 flex-1 font-display text-[1.3rem] font-semibold tracking-[-0.02em]">
            <button
              type="button"
              onClick={() => setDetails(true)}
              title={title}
              aria-label={`Open the full ${title} project`}
              className="block max-w-full truncate text-left transition-colors hover:text-accent"
            >
              {title}
            </button>
          </h3>
          {project.date && <span className="shrink-0 font-mono text-[0.6875rem] text-muted">{formatDate(project.date)}</span>}
        </div>
        <p className="truncate font-medium text-accent-text" title={project.role || undefined}>
          {project.role || "\u00a0"}
        </p>
        <ClampedText
          text={project.description}
          lines={4}
          onMore={() => setDetails(true)}
          moreLabel={`Read the full ${title} project`}
          className="leading-relaxed text-muted"
        />
        {tech.length > 0 && (
          <ul aria-label="Tech stack" className="mt-auto flex flex-wrap gap-2 pt-2">
            {shownTech.map((t) => (
              <li key={t} className="chip">
                {t}
              </li>
            ))}
            {hiddenTech > 0 && (
              <li>
                <button
                  type="button"
                  onClick={() => setDetails(true)}
                  aria-label={`Show all ${tech.length} technologies for ${title}`}
                  className="chip border-accent text-accent"
                >
                  +{hiddenTech} more
                </button>
              </li>
            )}
          </ul>
        )}
      </div>

      {project.featured && (
        <span className="absolute top-3 left-3 z-[1] inline-flex items-center gap-1.5 bg-accent px-2.5 py-1.5 font-mono text-[0.625rem] font-medium tracking-[0.1em] text-on-accent uppercase">
          <LuStar className="size-3.5" aria-hidden="true" />
          Featured
        </span>
      )}

      <VideoModal open={open} onClose={() => setOpen(false)} project={project} />
      <ProjectModal open={details} onClose={() => setDetails(false)} project={project} />
    </article>
  );
}
