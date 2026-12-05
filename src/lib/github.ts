/*
 * Minimal GitHub REST client for the editor. No backend: the browser talks to
 * api.github.com directly with your fine-grained token (Contents: read & write on
 * this one repo). The token is passed in per call and never stored or logged here.
 */

const API = "https://api.github.com";
export const CONTENT_PATH = "content/portfolio.json";

export interface RepoRef {
  owner: string;
  repo: string;
  branch: string;
}

export class GitHubError extends Error {
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = "GitHubError";
    this.status = status;
  }
}

/** Raised when the published content changed on GitHub after the editor loaded it. */
export class ConflictError extends Error {
  constructor() {
    super("The published content on GitHub changed since you loaded the editor (maybe from another device).");
    this.name = "ConflictError";
  }
}

function friendlyMessage(status: number, apiMessage: string): string {
  switch (status) {
    case 401:
      return "GitHub rejected the token. It may be mistyped, expired or revoked.";
    case 403:
      return /rate limit/i.test(apiMessage)
        ? "GitHub's API rate limit was reached. Wait a few minutes and try again."
        : "The token doesn't have permission for this. It needs Contents: Read and write on this repository.";
    case 404:
      return "Repository or file not found, or the token can't access this repository.";
    case 409:
    case 422:
      return `GitHub couldn't apply the change (${apiMessage || status}). Reload the latest version and try again.`;
    default:
      return `GitHub request failed (${status}${apiMessage ? `: ${apiMessage}` : ""}).`;
  }
}

async function gh<T>(token: string, path: string, init: RequestInit = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API}${path}`, {
      ...init,
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: `Bearer ${token}`,
        "X-GitHub-Api-Version": "2022-11-28",
        ...(init.body ? { "Content-Type": "application/json" } : {}),
      },
      cache: "no-store",
    });
  } catch {
    throw new GitHubError(0, "Couldn't reach GitHub. Check your internet connection.");
  }
  if (!res.ok) {
    let apiMessage = "";
    try {
      apiMessage = ((await res.json()) as { message?: string }).message ?? "";
    } catch {
      /* body wasn't JSON */
    }
    throw new GitHubError(res.status, friendlyMessage(res.status, apiMessage));
  }
  return (await res.json()) as T;
}

const enc = (s: string) => encodeURIComponent(s);
const repoPath = (r: { owner: string; repo: string }) => `/repos/${enc(r.owner)}/${enc(r.repo)}`;

/** Decode base64 from the Contents API into a UTF-8 string. */
function decodeBase64Utf8(b64: string): string {
  const bin = atob(b64.replace(/\s/g, ""));
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

/** Check the token works for this repo, find its default branch, and load the published content. */
export async function connect(token: string, owner: string, repo: string): Promise<{ ref: RepoRef; file: RemoteFile }> {
  const info = await gh<{ default_branch: string }>(token, repoPath({ owner, repo }));
  const ref: RepoRef = { owner, repo, branch: info.default_branch };
  // Reading the content file proves Contents access (the repo endpoint alone works for any public repo).
  const file = await getFile(token, ref, CONTENT_PATH);
  return { ref, file };
}

export interface RemoteFile {
  /** Git blob sha of the file. */
  sha: string;
  text: string;
}

export async function getFile(token: string, ref: RepoRef, path: string, at?: string): Promise<RemoteFile> {
  const res = await gh<{ sha: string; content?: string; encoding?: string }>(
    token,
    `${repoPath(ref)}/contents/${path.split("/").map(enc).join("/")}?ref=${enc(at ?? ref.branch)}`,
  );
  if (res.encoding !== "base64" || res.content === undefined) {
    throw new GitHubError(0, `${path} is too large to load through the API.`);
  }
  return { sha: res.sha, text: decodeBase64Utf8(res.content) };
}

export interface CommitSummary {
  sha: string;
  message: string;
  date: string;
  author: string;
  url: string;
}

/** Commits that changed the content file, newest first. */
export async function listContentCommits(token: string, ref: RepoRef, perPage = 30): Promise<CommitSummary[]> {
  const res = await gh<
    Array<{ sha: string; html_url: string; commit: { message: string; author: { name: string; date: string } | null } }>
  >(token, `${repoPath(ref)}/commits?path=${enc(CONTENT_PATH)}&sha=${enc(ref.branch)}&per_page=${perPage}`);
  return res.map((c) => ({
    sha: c.sha,
    message: c.commit.message,
    date: c.commit.author?.date ?? "",
    author: c.commit.author?.name ?? "",
    url: c.html_url,
  }));
}

/** Git's own blob hash, so we can know the new file sha without another request. */
export async function gitBlobSha(text: string): Promise<string> {
  const body = new TextEncoder().encode(text);
  const header = new TextEncoder().encode(`blob ${body.byteLength}\0`);
  const all = new Uint8Array(header.byteLength + body.byteLength);
  all.set(header, 0);
  all.set(body, header.byteLength);
  const digest = await crypto.subtle.digest("SHA-1", all);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

export type CommitFile = { path: string; text: string } | { path: string; base64: string };

export interface PublishOptions {
  files: CommitFile[];
  message: string;
  /** The content file sha the draft was based on. If GitHub has a different one, we stop. */
  expectedContentSha: string | null;
  onProgress?: (step: string) => void;
}

/**
 * Commit several files in ONE commit using the Git Data API:
 * ref → base commit → blobs for binary files → tree → commit → move the branch.
 */
export async function publishCommit(token: string, ref: RepoRef, opts: PublishOptions): Promise<{ commitSha: string }> {
  const r = repoPath(ref);
  const report = opts.onProgress ?? (() => undefined);

  report("Checking the latest version on GitHub…");
  const head = await gh<{ object: { sha: string } }>(token, `${r}/git/ref/heads/${enc(ref.branch)}`);
  const headSha = head.object.sha;

  if (opts.expectedContentSha) {
    const current = await gh<{ sha: string }>(token, `${r}/contents/${CONTENT_PATH}?ref=${headSha}`);
    if (current.sha !== opts.expectedContentSha) throw new ConflictError();
  }

  const baseCommit = await gh<{ tree: { sha: string } }>(token, `${r}/git/commits/${headSha}`);

  const tree: Array<{ path: string; mode: "100644"; type: "blob"; sha?: string; content?: string }> = [];
  const binaries = opts.files.filter((f): f is { path: string; base64: string } => "base64" in f);
  let n = 0;
  for (const file of binaries) {
    n += 1;
    report(`Uploading media ${n} of ${binaries.length}…`);
    const blob = await gh<{ sha: string }>(token, `${r}/git/blobs`, {
      method: "POST",
      body: JSON.stringify({ content: file.base64, encoding: "base64" }),
    });
    tree.push({ path: file.path, mode: "100644", type: "blob", sha: blob.sha });
  }
  for (const file of opts.files) {
    if ("text" in file) tree.push({ path: file.path, mode: "100644", type: "blob", content: file.text });
  }

  report("Creating the commit…");
  const newTree = await gh<{ sha: string }>(token, `${r}/git/trees`, {
    method: "POST",
    body: JSON.stringify({ base_tree: baseCommit.tree.sha, tree }),
  });
  const commit = await gh<{ sha: string }>(token, `${r}/git/commits`, {
    method: "POST",
    body: JSON.stringify({ message: opts.message, tree: newTree.sha, parents: [headSha] }),
  });

  report("Updating the branch…");
  await gh(token, `${r}/git/refs/heads/${enc(ref.branch)}`, {
    method: "PATCH",
    body: JSON.stringify({ sha: commit.sha, force: false }),
  });

  return { commitSha: commit.sha };
}

/** Read a File as base64 (without the data: prefix). */
export function fileToBase64(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(reader.error ?? new Error("Couldn't read the file"));
    reader.onload = () => {
      const result = String(reader.result);
      resolve(result.slice(result.indexOf(",") + 1));
    };
    reader.readAsDataURL(file);
  });
}
