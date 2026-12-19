import { useId } from "react";
import { LuArrowUpRight } from "react-icons/lu";
import { SiGithub } from "react-icons/si";
import type { ProjectItem } from "../schema/portfolio";
import { Modal } from "./Modal";
import { FittedPlayer } from "./FittedPlayer";
import { CloseButton, ExternalLink } from "./ui";

/** Full player with sound, opened by clicking a project's video preview. Keeps the video's own shape and always fits on screen. */
export function VideoModal({ open, onClose, project }: { open: boolean; onClose: () => void; project: ProjectItem }) {
  const titleId = useId();

  return (
    <Modal open={open} onClose={onClose} labelledBy={titleId} size="xl">
      <div className="flex items-center justify-between gap-3 py-2 pr-2 pl-5">
        <h2 id={titleId} className="truncate text-base font-semibold sm:text-lg">
          {project.title}
        </h2>
        <CloseButton onClick={onClose} label="Close video" />
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">
        <FittedPlayer project={project} autoPlay maxHeight="calc(100dvh - 10rem)" />
      </div>
      {(project.repoUrl || project.demoUrl) && (
        <div className="flex flex-wrap gap-2 px-5 py-4">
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
    </Modal>
  );
}
