/*
 * Local mode: in the editor app (`npm run editor`), Save writes straight into this project
 * (content/portfolio.json and public/media/) through the editor's dev server, no GitHub token
 * needed. The editor is never built or deployed, so none of this ships to GitHub Pages.
 */
export const LOCAL_MODE = import.meta.env.DEV;

async function post(url: string, body: BodyInit, type: string): Promise<void> {
  let res: Response;
  try {
    res = await fetch(url, { method: "POST", headers: { "Content-Type": type }, body });
  } catch {
    throw new Error("Couldn't reach the editor server. Is `npm run editor` still running?");
  }
  if (res.ok) return;
  const data = (await res.json().catch(() => null)) as { error?: string } | null;
  throw new Error(data?.error ?? `Saving failed (HTTP ${res.status}).`);
}

/** Writes one picked file to public/<path> (path looks like "media/name.ext"). */
export function saveLocalMedia(path: string, blob: Blob): Promise<void> {
  return post(`/__portfolio/media?path=${encodeURIComponent(path)}`, blob, "application/octet-stream");
}

/** Validates and writes content/portfolio.json. */
export function saveLocalContent(text: string): Promise<void> {
  return post("/__portfolio/content", text, "application/json");
}
