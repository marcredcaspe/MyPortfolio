import { useId } from "react";
import { LuArrowUpRight } from "react-icons/lu";
import { SiGithub } from "react-icons/si";
import type { ProjectItem } from "../schema/portfolio";
import { playerEmbedUrl } from "../lib/video";
import { useMediaResolver } from "../lib/media";
import { Modal } from "./Modal";
import { CloseButton, ExternalLink } from "./ui";

/** Full player with sound, opened by clicking a project's video preview. */
export function VideoModal({ open, onClose, project }: { open: boolean; onClose: () => void; project: ProjectItem }) {
  const titleId = useId();
  const resolve = useMediaResolver();
  const video = project.video;
  const embed = video && video.kind !== "file" ? playerEmbedUrl(video) : null;

  return (
    <Modal open={open} onClose={onClose} labelledBy={titleId} size="xl">
      <div className="flex items-center justify-between gap-3 py-2 pr-2 pl-5">
        <h2 id={titleId} className="truncate text-base font-semibold sm:text-lg">
          {project.title}
        </h2>
        <CloseButton onClick={onClose} label="Close video" />
      </div>
      <div className="aspect-video w-full bg-black">
        {video?.kind === "file" ? (
          <video
            src={resolve(video.src)}
            poster={project.poster ? resolve(project.poster) : undefined}
            controls
            autoPlay
            playsInline
            className="size-full"
          />
        ) : embed ? (
          <iframe
            src={embed}
            title={`${project.title} video`}
            allow="autoplay; fullscreen; picture-in-picture; encrypted-media"
            allowFullScreen
            className="size-full border-0"
          />
        ) : (
          <p className="flex size-full items-center justify-center p-6 text-center text-white/80">
            This video link couldn't be loaded.
          </p>
        )}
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
