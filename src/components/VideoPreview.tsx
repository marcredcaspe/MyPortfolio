import { useEffect, useRef, useState } from "react";
import { useInView, useReducedMotion } from "framer-motion";
import { LuCirclePlay, LuFilm, LuPlay, LuTimer, LuVolume2 } from "react-icons/lu";
import type { ProjectItem } from "../schema/portfolio";
import { PREVIEW_SECONDS, autoThumbnail, previewEmbedUrl } from "../lib/video";
import { useMediaResolver } from "../lib/media";
import { useMediaQuery } from "../lib/hooks";
import { cn } from "../lib/cn";

/*
 * Muted preview that loops the first 5 seconds of the video, on hover (mouse) or while in
 * view (touch screens). The whole frame is shown (no cropping), whatever the video's shape. Clicking opens the full player with sound. Never autoplays under
 * reduced motion. Google Drive can't autoplay muted, so Drive videos show the poster until
 * clicked. Projects without a video show a placeholder.
 */
export function VideoPreview({ project, onOpen }: { project: ProjectItem; onOpen: () => void }) {
  const { video, title } = project;
  const rootRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const reduce = useReducedMotion() ?? false;
  const touch = useMediaQuery("(hover: none)");
  const inView = useInView(rootRef, { amount: 0.6 });
  const [hovered, setHovered] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [loop, setLoop] = useState(0);
  const resolve = useMediaResolver();

  const poster = project.poster ? resolve(project.poster) : (autoThumbnail(video) ?? "");
  const fileSrc = video?.kind === "file" ? resolve(video.src) : "";
  const embed = video ? previewEmbedUrl(video) : null;
  const canPreview = !!video && !reduce && (video.kind === "file" || embed !== null);
  const active = canPreview && (hovered || (touch && inView));

  // Uploaded files: play, and jump back to 0 after PREVIEW_SECONDS.
  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    if (active) {
      el.currentTime = 0;
      el.play().catch(() => setPlaying(false));
    } else {
      el.pause();
      setPlaying(false);
    }
  }, [active]);

  // Embedded players (YouTube/Vimeo): restart the preview every PREVIEW_SECONDS.
  useEffect(() => {
    if (!active || !embed) return;
    const t = window.setInterval(() => setLoop((n) => n + 1), PREVIEW_SECONDS * 1000);
    return () => window.clearInterval(t);
  }, [active, embed]);

  return (
    <div
      ref={rootRef}
      className="relative aspect-video overflow-hidden bg-subtle"
      onPointerEnter={(e) => {
        if (e.pointerType === "mouse") setHovered(true);
      }}
      onPointerLeave={() => setHovered(false)}
    >
      {poster ? (
        <>
          {/* Blurred fill behind, so a tall or square poster isn't cropped and the frame isn't empty. */}
          <img src={poster} alt="" aria-hidden="true" loading="lazy" decoding="async" className="absolute inset-0 size-full scale-110 object-cover opacity-60 blur-2xl" />
          <img
            src={poster}
            alt=""
            loading="lazy"
            decoding="async"
            className="absolute inset-0 size-full object-contain transition-transform duration-700 ease-out group-hover:scale-[1.03] motion-reduce:transition-none"
          />
        </>
      ) : (
        <PosterPlaceholder hasVideo={!!video} />
      )}

      {video?.kind === "file" && (
        <video
          ref={videoRef}
          src={fileSrc}
          muted
          playsInline
          preload="metadata"
          aria-hidden="true"
          tabIndex={-1}
          onPlaying={() => setPlaying(true)}
          onTimeUpdate={(e) => {
            const el = e.currentTarget;
            if (el.currentTime >= PREVIEW_SECONDS) {
              el.currentTime = 0;
              if (el.paused) void el.play().catch(() => undefined);
            }
          }}
          onEnded={(e) => {
            const el = e.currentTarget;
            el.currentTime = 0;
            void el.play().catch(() => undefined);
          }}
          className={cn(
            "absolute inset-0 size-full object-contain transition-opacity duration-500",
            active && playing ? "opacity-100" : "opacity-0",
          )}
        />
      )}

      {active && embed && (
        <iframe
          key={loop}
          src={embed}
          title={`${title} preview`}
          aria-hidden="true"
          tabIndex={-1}
          allow="autoplay; encrypted-media; picture-in-picture"
          className="pointer-events-none absolute inset-0 size-full scale-[1.02] border-0"
        />
      )}

      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-linear-to-t from-black/50 via-transparent to-transparent" />

      {video ? (
        <button
          type="button"
          onClick={onOpen}
          onFocus={() => setHovered(true)}
          onBlur={() => setHovered(false)}
          aria-label={`Play the ${title || "project"} video with sound`}
          className="group/play absolute inset-0 flex items-center justify-center focus-visible:outline-offset-[-4px]"
        >
          <span
            className={cn(
              "flex size-14 items-center justify-center rounded-full bg-black/50 text-white ring-1 ring-white/25 backdrop-blur-md transition-all duration-300 group-hover/play:scale-110 motion-reduce:transition-none",
              active && "scale-90 opacity-0 group-hover/play:opacity-100",
            )}
          >
            <LuPlay className="ml-0.5 size-6" aria-hidden="true" />
          </span>
          {active ? (
            <>
              <span className="absolute top-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-black/60 px-2.5 py-1 font-mono text-[0.6875rem] text-white backdrop-blur">
                <LuTimer className="size-3.5" aria-hidden="true" />
                {PREVIEW_SECONDS}s preview
              </span>
              <span className="absolute right-3 bottom-3 inline-flex items-center gap-1.5 rounded-full bg-black/60 px-3 py-1 font-mono text-xs text-white backdrop-blur">
                <LuVolume2 className="size-3.5" aria-hidden="true" />
                Click for full video
              </span>
            </>
          ) : (
            canPreview && (
              <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-black/55 px-2.5 py-1 font-mono text-[0.6875rem] text-white/90 backdrop-blur">
                <LuCirclePlay className="size-3.5" aria-hidden="true" />
                {touch ? "Previews in view" : "Hover to preview"}
              </span>
            )
          )}
        </button>
      ) : null}
    </div>
  );
}

/** Shown when a project has no poster: a framed "video" slot, so the card never looks empty. */
function PosterPlaceholder({ hasVideo }: { hasVideo: boolean }) {
  return (
    <div
      aria-hidden="true"
      className="absolute inset-0"
      style={{
        background:
          "radial-gradient(120% 120% at 0% 0%, color-mix(in oklab, var(--accent) 34%, transparent), transparent 55%), radial-gradient(100% 100% at 100% 100%, color-mix(in oklab, var(--mesh-3) 45%, transparent), transparent 60%)",
      }}
    >
      <div className="dots absolute inset-0 opacity-30" />
      <div className="absolute inset-4 rounded-2xl border border-dashed border-white/20" />
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-white/85">
        <span className="flex size-14 items-center justify-center rounded-full bg-black/35 ring-1 ring-white/20 backdrop-blur">
          {hasVideo ? <LuPlay className="ml-0.5 size-6" /> : <LuFilm className="size-6" />}
        </span>
        {!hasVideo && <span className="font-mono text-xs tracking-wider uppercase">Video preview coming soon</span>}
      </div>
    </div>
  );
}
