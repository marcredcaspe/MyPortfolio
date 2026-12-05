import type { RepoRef } from "./github";

/*
 * Which GitHub repo this site lives in, and where it's published.
 * - In GitHub Actions the build reads GITHUB_REPOSITORY and the Pages URL automatically.
 * - On your computer it reads the "origin" remote from .git/config.
 * - If neither is known (no remote yet), the editor asks for it once and remembers it.
 */

const REPO_KEY = "portfolio.repo";

export function detectedRepo(): { owner: string; repo: string } | null {
  const fromBuild = (typeof __GITHUB_REPO__ === "string" ? __GITHUB_REPO__ : "").trim();
  const fromStorage = (() => {
    try {
      return localStorage.getItem(REPO_KEY) ?? "";
    } catch {
      return "";
    }
  })();
  return parseRepo(fromBuild) ?? parseRepo(fromStorage);
}

export function rememberRepo(fullName: string) {
  try {
    localStorage.setItem(REPO_KEY, fullName);
  } catch {
    /* not critical */
  }
}

export function parseRepo(value: string): { owner: string; repo: string } | null {
  const m = /^\s*(?:https?:\/\/github\.com\/)?([\w.-]+)\/([\w.-]+?)(?:\.git)?\/?\s*$/.exec(value);
  return m ? { owner: m[1], repo: m[2] } : null;
}

/** The public URL of the live site. */
export function liveSiteUrl(ref: Pick<RepoRef, "owner" | "repo"> | null): string {
  if (import.meta.env.PROD) {
    // The editor is served from the live site itself, so its own base URL is the site.
    return new URL(import.meta.env.BASE_URL, window.location.origin).href;
  }
  const fromBuild = typeof __SITE_URL__ === "string" ? __SITE_URL__ : "";
  if (fromBuild) return fromBuild.replace(/\/?$/, "/");
  if (!ref) return "";
  const userSite = ref.repo.toLowerCase() === `${ref.owner.toLowerCase()}.github.io`;
  return userSite ? `https://${ref.owner}.github.io/` : `https://${ref.owner}.github.io/${ref.repo}/`;
}

export function actionsUrl(ref: Pick<RepoRef, "owner" | "repo">): string {
  return `https://github.com/${ref.owner}/${ref.repo}/actions`;
}

/**
 * Wait until the live site reports the given commit in /version.json
 * (written by every build). Resolves "live", or "timeout" after ~12 minutes.
 */
export async function waitForDeploy(siteUrl: string, commitSha: string, signal: AbortSignal): Promise<"live" | "timeout"> {
  const deadline = Date.now() + 12 * 60 * 1000;
  while (Date.now() < deadline) {
    if (signal.aborted) return "timeout";
    try {
      const res = await fetch(`${siteUrl}version.json?t=${Date.now()}`, { cache: "no-store", signal });
      if (res.ok) {
        const v = (await res.json()) as { commit?: string };
        if (v.commit === commitSha) return "live";
      }
    } catch {
      /* not deployed yet, or offline for a moment; keep waiting */
    }
    await new Promise((r) => setTimeout(r, 6000));
  }
  return "timeout";
}
