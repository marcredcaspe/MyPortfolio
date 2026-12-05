import { createContext, useContext } from "react";

/*
 * Media paths in portfolio.json are either full URLs ("https://…") or files in public/
 * ("media/demo.mp4"). Files in public/ are served under the site's base path, which is
 * "/" for username.github.io repos and "/<repo>/" for other repos.
 *
 * The editor overrides the resolver so files you've picked but not yet published
 * (kept in IndexedDB) still preview instantly.
 */

export type MediaResolver = (src: string) => string;

export function resolvePublicPath(src: string): string {
  const s = src.trim();
  if (!s) return "";
  if (/^(https?:|data:|blob:)/i.test(s)) return s;
  const base = import.meta.env.BASE_URL || "/";
  return base.replace(/\/?$/, "/") + s.replace(/^\/+/, "");
}

export const MediaResolverContext = createContext<MediaResolver>(resolvePublicPath);

/** Resolve a media path from portfolio.json into a URL the browser can load. */
export function useMediaUrl(src: string): string {
  const resolve = useContext(MediaResolverContext);
  return resolve(src);
}

export function useMediaResolver(): MediaResolver {
  return useContext(MediaResolverContext);
}

export const MB = 1024 * 1024;
/** Above this we warn and recommend a link instead. */
export const WARN_BYTES = 25 * MB;
/** GitHub rejects files above this size. */
export const MAX_BYTES = 100 * MB;

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < MB) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / MB).toFixed(1)} MB`;
}
