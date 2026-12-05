import type { Video } from "../schema/portfolio";

/** Turn a pasted link into a Video, or null if it isn't a YouTube / Vimeo / Google Drive link. */
export function parseVideoLink(input: string): Video | null {
  const raw = input.trim();
  if (!raw) return null;
  let url: URL;
  try {
    url = new URL(raw.startsWith("http") ? raw : `https://${raw}`);
  } catch {
    return null;
  }
  const host = url.hostname.replace(/^www\./, "").replace(/^m\./, "");

  if (host === "youtu.be" || host.endsWith("youtube.com") || host === "youtube-nocookie.com") {
    return youtubeId(url) ? { kind: "youtube", src: raw } : null;
  }
  if (host === "vimeo.com" || host === "player.vimeo.com") {
    return vimeoParts(url) ? { kind: "vimeo", src: raw } : null;
  }
  if (host === "drive.google.com") {
    return driveId(url) ? { kind: "drive", src: raw } : null;
  }
  return null;
}

function youtubeId(url: URL): string | null {
  const host = url.hostname.replace(/^www\./, "").replace(/^m\./, "");
  let id: string | null = null;
  if (host === "youtu.be") id = url.pathname.slice(1).split("/")[0];
  else if (url.pathname === "/watch") id = url.searchParams.get("v");
  else {
    const m = /^\/(?:embed|shorts|live|v)\/([^/?#]+)/.exec(url.pathname);
    if (m) id = m[1];
  }
  return id && /^[\w-]{6,}$/.test(id) ? id : null;
}

function vimeoParts(url: URL): { id: string; hash: string | null } | null {
  // vimeo.com/123456, vimeo.com/123456/abcdef (unlisted), player.vimeo.com/video/123456?h=abcdef
  const parts = url.pathname.split("/").filter(Boolean);
  const idx = parts[0] === "video" ? 1 : parts.findIndex((p) => /^\d+$/.test(p));
  const id = idx >= 0 ? parts[idx] : undefined;
  if (!id || !/^\d+$/.test(id)) return null;
  const next = parts[idx + 1];
  const hash = url.searchParams.get("h") ?? (next && /^[a-f0-9]+$/i.test(next) ? next : null);
  return { id, hash };
}

function driveId(url: URL): string | null {
  const m = /\/file\/d\/([^/]+)/.exec(url.pathname);
  if (m) return m[1];
  return url.searchParams.get("id");
}

function safeUrl(src: string): URL | null {
  try {
    return new URL(src.startsWith("http") ? src : `https://${src}`);
  } catch {
    return null;
  }
}

/** Hover previews loop only the first few seconds of a video. */
export const PREVIEW_SECONDS = 5;

/** Embed URL for the muted, looping hover preview. Null when the host can't autoplay muted (Drive). */
export function previewEmbedUrl(video: Video): string | null {
  const url = safeUrl(video.src);
  if (!url) return null;
  if (video.kind === "youtube") {
    const id = youtubeId(url);
    if (!id) return null;
    return `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&mute=1&controls=0&loop=1&playlist=${id}&start=0&end=${PREVIEW_SECONDS}&playsinline=1&rel=0&modestbranding=1`;
  }
  if (video.kind === "vimeo") {
    const v = vimeoParts(url);
    if (!v) return null;
    return `https://player.vimeo.com/video/${v.id}?background=1&autoplay=1&muted=1&loop=1${v.hash ? `&h=${v.hash}` : ""}`;
  }
  return null;
}

/** Embed URL for the full player (with sound) shown in the modal. */
export function playerEmbedUrl(video: Video): string | null {
  const url = safeUrl(video.src);
  if (!url) return null;
  if (video.kind === "youtube") {
    const id = youtubeId(url);
    return id ? `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&playsinline=1` : null;
  }
  if (video.kind === "vimeo") {
    const v = vimeoParts(url);
    return v ? `https://player.vimeo.com/video/${v.id}?autoplay=1${v.hash ? `&h=${v.hash}` : ""}` : null;
  }
  if (video.kind === "drive") {
    const id = driveId(url);
    return id ? `https://drive.google.com/file/d/${id}/preview` : null;
  }
  return null;
}

/** A thumbnail we can get without an API key (YouTube only). */
export function autoThumbnail(video: Video | null): string | null {
  if (!video || video.kind !== "youtube") return null;
  const url = safeUrl(video.src);
  const id = url ? youtubeId(url) : null;
  return id ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : null;
}

export const VIDEO_KIND_LABEL: Record<Video["kind"], string> = {
  youtube: "YouTube",
  vimeo: "Vimeo",
  drive: "Google Drive",
  file: "Uploaded file",
};
