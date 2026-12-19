import { useState, type SyntheticEvent } from "react";
import type { ProjectItem } from "../schema/portfolio";
import { playerEmbedUrl } from "../lib/video";
import { useMediaResolver } from "../lib/media";
import { cn } from "../lib/cn";

/*
 * Full video player that keeps the video's own shape. An uploaded file reports its real
 * size once it loads, so a phone recording stays tall and a screen recording stays wide;
 * links (YouTube, Vimeo, Drive) use 16:9. The player is also capped in height so the whole
 * video always fits on screen, never cut off at the bottom.
 */
export function FittedPlayer({
  project,
  maxHeight,
  autoPlay = false,
  className,
}: {
  project: ProjectItem;
  /** CSS height the player may not exceed, e.g. "calc(100dvh - 11rem)". */
  maxHeight: string;
  autoPlay?: boolean;
  className?: string;
}) {
  const resolve = useMediaResolver();
  const video = project.video;
  const embed = video && video.kind !== "file" ? playerEmbedUrl(video) : null;
  const [ratio, setRatio] = useState(16 / 9);

  if (!video) return null;

  return (
    <div className={cn("flex w-full justify-center bg-black", className)}>
      <div
        className="relative max-w-full"
        style={{
          aspectRatio: String(ratio),
          // As wide as possible, but never taller than maxHeight.
          width: `min(100%, calc(${maxHeight} * ${ratio}))`,
        }}
      >
        {video.kind === "file" ? (
          <video
            src={resolve(video.src)}
            poster={project.poster ? resolve(project.poster) : undefined}
            controls
            autoPlay={autoPlay}
            playsInline
            preload="metadata"
            onLoadedMetadata={(e: SyntheticEvent<HTMLVideoElement>) => {
              const { videoWidth: w, videoHeight: h } = e.currentTarget;
              if (w > 0 && h > 0) setRatio(w / h);
            }}
            className="absolute inset-0 size-full object-contain"
          />
        ) : embed ? (
          <iframe
            src={embed}
            title={`${project.title} video`}
            allow="autoplay; fullscreen; picture-in-picture; encrypted-media"
            allowFullScreen
            className="absolute inset-0 size-full border-0"
          />
        ) : (
          <p className="absolute inset-0 flex items-center justify-center p-6 text-center text-white/80">This video link couldn't be loaded.</p>
        )}
      </div>
    </div>
  );
}
