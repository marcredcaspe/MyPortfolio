/*
 * Local mode: in the editor app (`npm run editor`), Save writes straight into this project
 * (content/portfolio.json and public/media/) through the editor's dev server, no GitHub token
 * needed. The editor is never built or deployed, so none of this ships to GitHub Pages.
 */
export const LOCAL_MODE = import.meta.env.DEV;

async function post<T = unknown>(url: string, body: BodyInit, type: string): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, { method: "POST", headers: { "Content-Type": type }, body });
  } catch {
    throw new Error("Couldn't reach the editor server. Is `npm run editor` still running?");
  }
  const data = (await res.json().catch(() => null)) as (T & { error?: string }) | null;
  if (res.ok) return data as T;
  throw new Error(data?.error ?? `Saving failed (HTTP ${res.status}).`);
}

/** Writes one picked file to public/<path> (path looks like "media/name.ext"). */
export async function saveLocalMedia(path: string, blob: Blob): Promise<void> {
  await post(`/__portfolio/media?path=${encodeURIComponent(path)}`, blob, "application/octet-stream");
}

/** Validates and writes content/portfolio.json. */
export async function saveLocalContent(text: string): Promise<void> {
  await post("/__portfolio/content", text, "application/json");
}

export interface TokenCheck {
  /** ok = accepted; invalid = expired, revoked or mistyped; error = GitHub answered something else. */
  status: "ok" | "invalid" | "error";
  /** ISO date the token stops working, or null if it never expires (or GitHub didn't say). */
  expiresAt: string | null;
  httpStatus?: number;
}

/** Asks the editor's local server to check the token with GitHub (it can read the expiry date). */
export function checkToken(token: string, owner: string, repo: string): Promise<TokenCheck> {
  return post("/__portfolio/token/check", JSON.stringify({ token, owner, repo }), "application/json");
}

/** How many commits GitHub has that this laptop doesn't (after a fetch). */
export function gitCheck(): Promise<{ branch: string; behind: number }> {
  return post("/__portfolio/git/check", "{}", "application/json");
}

/** Commits the saved content + media with your git login and pushes it. */
export function gitPublish(message: string): Promise<{ commit: string; nothing?: boolean }> {
  return post("/__portfolio/git/publish", JSON.stringify({ message }), "application/json");
}
