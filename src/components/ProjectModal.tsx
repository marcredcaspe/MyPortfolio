import { useId } from "react";
import { LuArrowUpRight } from "react-icons/lu";
import { SiGithub } from "react-icons/si";
import type { ProjectItem } from "../schema/portfolio";
import { playerEmbedUrl } from "../lib/video";
import { useMediaResolver } from "../lib/media";
import { formatDate } from "../lib/sections";
import { Modal } from "./Modal";
import { CloseButton, ExternalLink } from "./ui";

/** The whole project in one large pop-up: video (with sound), full description, full tech list, links. */
export function ProjectModal({ open, onClose, project }: { open: boolean; onClose: () => void; project: ProjectItem }) {
  const titleId = useId();
  const resolve = useMediaResolver();
  const video = project.video;
  const embed = video && video.kind !== "file" ? playerEmbedUrl(video) : null;
  const tech = project.tech.filter((t) => t.trim());

  return (
    <Modal open={open} onClose={onClose} labelledBy={titleId} size="xl">
      <div className="flex items-center justify-between gap-3 border-b border-line py-2 pr-2 pl-5">
        <h2 id={titleId} className="truncate text-base font-semibold sm:text-lg">
          {project.title || "Untitled project"}
        </h2>
        <CloseButton onClick={onClose} label="Close project" />
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {video?.kind === "file" ? (
          <div className="aspect-video w-full bg-black">
            <video
              src={resolve(video.src)}
              poster={project.poster ? resolve(project.poster) : undefined}
              controls
              playsInline
              preload="metadata"
              className="size-full"
            />
          </div>
        ) : embed ? (
          <div className="aspect-video w-full bg-black">
            <iframe
              src={embed}
              title={`${project.title} video`}
              allow="autoplay; fullscreen; picture-in-picture; encrypted-media"
              allowFullScreen
              className="size-full border-0"
            />
          </div>
        ) : project.poster ? (
          <img src={resolve(project.poster)} alt="" className="max-h-[50vh] w-full bg-black object-contain" />
        ) : null}

        <div className="space-y-5 p-5 sm:p-7">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
              <p className="font-display text-2xl font-bold tracking-[-0.03em] sm:text-4xl">{project.title || "Untitled project"}</p>
              {project.date && <span className="font-mono text-xs text-muted">{formatDate(project.date)}</span>}
            </div>
            {project.role && <p className="font-medium text-accent-text">{project.role}</p>}
          </div>

          {project.description && <p className="text-[1.0625rem] leading-relaxed whitespace-pre-line text-muted">{project.description}</p>}

          {tech.length > 0 && (
            <div>
              <h3 className="eyebrow mb-2">Tech stack</h3>
              <ul className="flex flex-wrap gap-2">
                {tech.map((t) => (
                  <li key={t} className="chip">
                    {t}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {(project.repoUrl || project.demoUrl) && (
            <div className="flex flex-wrap gap-2 pt-1">
              {project.repoUrl && (
                <ExternalLink href={project.repoUrl} className="btn btn-primary btn-sm">
                  <SiGithub className="size-4" aria-hidden="true" />
                  View on GitHub
                </ExternalLink>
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
      </div>
    </Modal>
  );
}
