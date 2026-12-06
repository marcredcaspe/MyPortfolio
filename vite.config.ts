import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { execFile } from "node:child_process";
import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import type { IncomingMessage, ServerResponse } from "node:http";
import { resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { PortfolioSchema, formatIssues, type Portfolio } from "./src/schema/portfolio";

const root = fileURLToPath(new URL(".", import.meta.url));
const CONTENT_FILE = resolve(root, "content/portfolio.json");
const MEDIA_DIR = resolve(root, "public/media");
const MAX_MEDIA_BYTES = 100 * 1024 * 1024; // same hard limit as the editor
const MAX_CONTENT_BYTES = 5 * 1024 * 1024;

/*
 * Paths and URLs come from the GitHub Pages workflow (see .github/workflows/deploy.yml):
 *   BASE_PATH  ""      for username.github.io or a custom domain, "/repo" otherwise
 *   SITE_URL   "https://username.github.io/repo"
 * Locally both are empty and the site runs at "/".
 */
const basePath = (process.env.BASE_PATH ?? "").replace(/\/+$/, "");
const siteUrl = (process.env.SITE_URL ?? "").replace(/\/+$/, "");

/** "owner/repo" from Actions, or from the "origin" remote in .git/config. */
function detectRepo(): string {
  if (process.env.GITHUB_REPOSITORY) return process.env.GITHUB_REPOSITORY;
  try {
    const config = readFileSync(resolve(root, ".git/config"), "utf8");
    const origin = /\[remote "origin"\]([^[]*)/.exec(config)?.[1] ?? "";
    const url = /url\s*=\s*(\S+)/.exec(origin)?.[1] ?? "";
    const m = /github\.com[:/]([\w.-]+)\/([\w.-]+?)(?:\.git)?\/?$/.exec(url);
    return m ? `${m[1]}/${m[2]}` : "";
  } catch {
    return "";
  }
}

function loadContent(): { data: Portfolio; error?: undefined } | { data?: undefined; error: string } {
  let json: unknown;
  try {
    json = JSON.parse(readFileSync(CONTENT_FILE, "utf8"));
  } catch (e) {
    return { error: `content/portfolio.json is not valid JSON.\n${(e as Error).message}` };
  }
  const result = PortfolioSchema.safeParse(json);
  return result.success
    ? { data: result.data }
    : { error: `content/portfolio.json doesn't match the schema:\n${formatIssues(result.error)}` };
}

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const absolute = (path: string, base: string) => {
  if (!path) return "";
  if (/^https?:\/\//.test(path)) return path;
  return siteUrl ? `${siteUrl}/${path.replace(/^\/+/, "")}` : `${base}${path.replace(/^\/+/, "")}`;
};

function headTags(data: Portfolio, base: string): string {
  const title = data.site.title || data.profile.name;
  const description = data.site.description;
  const pageUrl = siteUrl ? `${siteUrl}/` : "";
  const image = absolute(data.site.ogImage, base);
  const sameAs = data.contact.socials.filter((s) => s.visible && /^https?:\/\//.test(s.url)).map((s) => s.url);
  const person: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: data.profile.name,
    jobTitle: data.profile.headline || undefined,
    url: pageUrl || undefined,
    image: data.profile.avatar ? absolute(data.profile.avatar, base) : undefined,
    sameAs: sameAs.length ? sameAs : undefined,
  };
  return [
    `<title>${esc(title)}</title>`,
    `<meta name="description" content="${esc(description)}" />`,
    pageUrl && `<link rel="canonical" href="${esc(pageUrl)}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:title" content="${esc(title)}" />`,
    `<meta property="og:description" content="${esc(description)}" />`,
    pageUrl && `<meta property="og:url" content="${esc(pageUrl)}" />`,
    image && `<meta property="og:image" content="${esc(image)}" />`,
    image && `<meta property="og:image:width" content="1200" />`,
    image && `<meta property="og:image:height" content="630" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${esc(title)}" />`,
    `<meta name="twitter:description" content="${esc(description)}" />`,
    image && `<meta name="twitter:image" content="${esc(image)}" />`,
    `<script type="application/ld+json">${JSON.stringify(person).replace(/</g, "\\u003c")}</script>`,
  ]
    .filter(Boolean)
    .join("\n    ");
}

/** Plain HTML for crawlers and visitors without JavaScript. */
function noscript(data: Portfolio): string {
  const projects = data.sections
    .flatMap((s) => (s.type === "projects" && s.visible ? s.items : []))
    .filter((p) => p.visible);
  const about = data.profile.about
    .split(/\n\s*\n/)
    .filter((p) => p.trim())
    .map((p) => `<p>${esc(p.trim())}</p>`)
    .join("");
  const list = projects
    .map(
      (p) =>
        `<li><strong>${esc(p.title)}</strong>: ${esc(p.description)}${p.repoUrl ? ` <a href="${esc(p.repoUrl)}">GitHub</a>` : ""}</li>`,
    )
    .join("");
  return `<noscript><main style="max-width:44rem;margin:4rem auto;padding:0 1rem;font-family:system-ui;color:#f5f5f6"><h1>${esc(
    data.profile.name,
  )}</h1><p>${esc(data.profile.headline)}</p>${about}${list ? `<h2>Projects</h2><ul>${list}</ul>` : ""}</main></noscript>`;
}

/* ------------------------------------------------------------------------- */
/* Local editing (npm run dev only)                                           */
/* ------------------------------------------------------------------------- */

type Next = (err?: unknown) => void;
type Middleware = (req: IncomingMessage, res: ServerResponse, next: Next) => void;

/*
 * The editor is a separate app (editor/index.html), started with `npm run editor`
 * (Vite in "editor" mode on port 5174). It is never part of the built site, and the
 * normal dev server (`npm run dev`) refuses to serve it.
 */
const EDITOR_PAGE = /^\/(editor|admin)(\/|$)/i;

/** Editor app: "/" opens the editor page. */
function editorHome(): Middleware {
  return (req, _res, next) => {
    const [path, query] = (req.url ?? "/").split("?");
    if (path === "/" || path === "/index.html") req.url = `/editor/index.html${query ? `?${query}` : ""}`;
    next();
  };
}

/** Public dev server: there is no editor here. */
function noEditor(): Middleware {
  return (req, res, next) => {
    const path = (req.url ?? "/").split("?")[0];
    if (!EDITOR_PAGE.test(path) && !path.startsWith("/__portfolio/")) return next();
    res.statusCode = 404;
    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    res.end("Not found. The editor runs separately: npm run editor");
  };
}

const LOCAL_HOST = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i;

/** Only accept requests that come from the editor page on this computer. */
function fromThisComputer(req: IncomingMessage): boolean {
  const host = req.headers.host ?? "";
  const origin = req.headers.origin ?? "";
  if (!LOCAL_HOST.test(host)) return false;
  try {
    const o = new URL(origin);
    return o.protocol === "http:" && LOCAL_HOST.test(o.host) && o.host === host;
  } catch {
    return false;
  }
}

function readBody(req: IncomingMessage, limit: number): Promise<Buffer> {
  return new Promise((done, fail) => {
    const chunks: Buffer[] = [];
    let size = 0;
    req.on("data", (c: Buffer) => {
      size += c.length;
      if (size > limit) {
        fail(new Error(`File is over the ${Math.round(limit / 1024 / 1024)} MB limit.`));
        req.destroy();
        return;
      }
      chunks.push(c);
    });
    req.on("end", () => done(Buffer.concat(chunks)));
    req.on("error", fail);
  });
}

/** When the editor itself last saved content/portfolio.json (its page already shows that state). */
let ownContentWriteAt = 0;

/** Write via a temp file + rename, so a half-written file is never picked up. */
function writeAtomic(file: string, data: Buffer | string) {
  const tmp = `${file}.tmp-${process.pid}`;
  writeFileSync(tmp, data);
  renameSync(tmp, file);
}

/** Runs git in this folder with your normal git login. Never prompts in the terminal. */
function git(args: string[], timeout = 180_000): Promise<string> {
  return new Promise((done, fail) => {
    execFile(
      "git",
      args,
      { cwd: root, timeout, windowsHide: true, maxBuffer: 16 * 1024 * 1024, env: { ...process.env, GIT_TERMINAL_PROMPT: "0" } },
      (err, stdout, stderr) => {
        if (!err) return done(String(stdout).trim());
        if ((err as NodeJS.ErrnoException).code === "ENOENT") return fail(new Error("Git isn't installed (or isn't on PATH), so the editor can't publish."));
        fail(new Error(`${String(stderr)}${String(stdout)}`.trim() || err.message));
      },
    );
  });
}

/**
 * GitHub sends a token's expiry in the "GitHub-Authentication-Token-Expiration" header,
 * e.g. "2027-01-05 03:57:00 +0800" or "… UTC". Browsers can't read that header (GitHub doesn't
 * expose it to web pages), so the editor asks this local server to check instead.
 */
function parseGitHubDate(raw: string | null): string | null {
  if (!raw) return null;
  const m = raw.trim().match(/^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2}:\d{2})\s*(UTC|Z|[+-]\d{2}:?\d{2})?$/i);
  const iso = m ? `${m[1]}T${m[2]}${!m[3] || /^(utc|z)$/i.test(m[3]) ? "Z" : m[3].replace(/^([+-]\d{2}):?(\d{2})$/, "$1:$2")}` : raw;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

/** Only these paths are ever committed by the editor; your other work is left alone. */
const PUBLISH_PATHS = ["content/portfolio.json", "public/media"];

/**
 * Lets the editor save straight into this folder while `npm run dev` is running:
 *   POST /__portfolio/media?path=media/<name>   raw file body  → public/media/<name>
 *   POST /__portfolio/content                   JSON body      → content/portfolio.json (validated)
 * Editor app only (`npm run editor`): none of this exists in the built site or in `npm run dev`.
 */
function localSave(): Middleware {
  const reply = (res: ServerResponse, status: number, body: Record<string, unknown>) => {
    res.statusCode = status;
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify(body));
  };
  return (req, res, next) => {
    const url = new URL(req.url ?? "/", "http://localhost");
    if (!url.pathname.startsWith("/__portfolio/")) return next();
    if (req.method !== "POST") return reply(res, 405, { error: "Use POST." });
    if (!fromThisComputer(req)) return reply(res, 403, { error: "Local saving only works from this computer." });
    const type = req.headers["content-type"] ?? "";

    if (url.pathname === "/__portfolio/media") {
      const rel = url.searchParams.get("path") ?? "";
      if (!/^media\/[A-Za-z0-9][A-Za-z0-9._-]{0,150}$/.test(rel) || rel.includes("..")) {
        return reply(res, 400, { error: "Bad media file name." });
      }
      if (!type.startsWith("application/octet-stream")) return reply(res, 415, { error: "Send the file as application/octet-stream." });
      const target = resolve(root, "public", rel);
      if (!target.startsWith(MEDIA_DIR + sep)) return reply(res, 400, { error: "Bad media path." });
      readBody(req, MAX_MEDIA_BYTES)
        .then((buf) => {
          mkdirSync(MEDIA_DIR, { recursive: true });
          writeAtomic(target, buf);
          reply(res, 200, { ok: true, path: rel, bytes: buf.length });
        })
        .catch((e: Error) => reply(res, 413, { error: e.message }));
      return;
    }

    if (url.pathname === "/__portfolio/content") {
      if (!type.startsWith("application/json")) return reply(res, 415, { error: "Send the content as JSON." });
      readBody(req, MAX_CONTENT_BYTES)
        .then((buf) => {
          let json: unknown;
          try {
            json = JSON.parse(buf.toString("utf8"));
          } catch {
            return reply(res, 400, { error: "The content isn't valid JSON." });
          }
          const result = PortfolioSchema.safeParse(json);
          if (!result.success) return reply(res, 422, { error: `Can't save yet:\n${formatIssues(result.error)}` });
          ownContentWriteAt = Date.now();
          writeAtomic(CONTENT_FILE, `${JSON.stringify(json, null, 2)}\n`);
          reply(res, 200, { ok: true });
        })
        .catch((e: Error) => reply(res, 413, { error: e.message }));
      return;
    }

    // Is this token still accepted, and when does it expire? (The token is only sent to GitHub, never logged.)
    if (url.pathname === "/__portfolio/token/check") {
      if (!type.startsWith("application/json")) return reply(res, 415, { error: "Send JSON." });
      readBody(req, 16 * 1024)
        .then(async (buf) => {
          const { token, owner, repo } = JSON.parse(buf.toString("utf8")) as Record<string, unknown>;
          const name = /^[A-Za-z0-9._-]{1,100}$/;
          if (typeof token !== "string" || !/^[A-Za-z0-9_]{20,255}$/.test(token)) return reply(res, 400, { error: "That doesn't look like a GitHub token." });
          if (typeof owner !== "string" || typeof repo !== "string" || !name.test(owner) || !name.test(repo)) {
            return reply(res, 400, { error: "Bad repository name." });
          }
          let gh: Response;
          try {
            gh = await fetch(`https://api.github.com/repos/${owner}/${repo}`, {
              headers: {
                Accept: "application/vnd.github+json",
                Authorization: `Bearer ${token}`,
                "X-GitHub-Api-Version": "2022-11-28",
                "User-Agent": "portfolio-editor",
              },
            });
          } catch {
            return reply(res, 502, { error: "Couldn't reach GitHub. Check your internet connection." });
          }
          const expiresAt = parseGitHubDate(gh.headers.get("github-authentication-token-expiration"));
          if (gh.status === 401) return reply(res, 200, { status: "invalid", expiresAt });
          if (!gh.ok) return reply(res, 200, { status: "error", httpStatus: gh.status, expiresAt });
          reply(res, 200, { status: "ok", expiresAt });
        })
        .catch((e: Error) => reply(res, 500, { error: `Couldn't check the token: ${e.message}` }));
      return;
    }

    // Before publishing: is GitHub ahead of this laptop?
    if (url.pathname === "/__portfolio/git/check") {
      (async () => {
        const branch = await git(["rev-parse", "--abbrev-ref", "HEAD"]);
        await git(["fetch", "--quiet", "origin", branch]);
        const behind = Number(await git(["rev-list", "--count", `HEAD..origin/${branch}`]));
        reply(res, 200, { ok: true, branch, behind });
      })().catch((e: Error) => reply(res, 500, { error: `Couldn't check GitHub: ${e.message}` }));
      return;
    }

    // Commit the saved content + media and push them.
    if (url.pathname === "/__portfolio/git/publish") {
      if (!type.startsWith("application/json")) return reply(res, 415, { error: "Send JSON." });
      readBody(req, 64 * 1024)
        .then(async (buf) => {
          const { message } = JSON.parse(buf.toString("utf8")) as { message?: unknown };
          const msg = typeof message === "string" && message.trim() ? message.trim().slice(0, 4000) : "Update portfolio";
          const branch = await git(["rev-parse", "--abbrev-ref", "HEAD"]);
          await git(["add", "--", ...PUBLISH_PATHS]);
          let staged = false;
          try {
            await git(["diff", "--cached", "--quiet", "--", ...PUBLISH_PATHS]);
          } catch {
            staged = true; // exit code 1 = there are staged changes
          }
          if (staged) await git(["commit", "-m", msg, "--", ...PUBLISH_PATHS]);
          const ahead = Number(await git(["rev-list", "--count", `origin/${branch}..HEAD`]));
          const commit = await git(["rev-parse", "HEAD"]);
          if (ahead === 0) return reply(res, 200, { ok: true, nothing: true, commit });
          await git(["push", "origin", branch]);
          reply(res, 200, { ok: true, commit });
        })
        .catch((e: Error) => reply(res, 500, { error: `Publishing failed: ${e.message}` }));
      return;
    }

    reply(res, 404, { error: "Unknown endpoint." });
  };
}

/** Validates content, injects SEO tags, and writes version.json, robots.txt and sitemap.xml. */
function portfolio({ editor }: { editor: boolean }): Plugin {
  let command: "build" | "serve" = "serve";
  let base = "/";
  const norm = (p: string) => p.replace(/\\/g, "/").toLowerCase();

  return {
    name: "portfolio-content",
    configResolved(config) {
      command = config.command;
      base = config.base;
    },
    configureServer(server) {
      if (editor) {
        server.middlewares.use(editorHome());
        server.middlewares.use(localSave());
      } else {
        server.middlewares.use(noEditor());
      }
    },
    configurePreviewServer(server) {
      server.middlewares.use(noEditor());
    },
    buildStart() {
      const { error } = loadContent();
      if (!error) return;
      if (command === "build") this.error(error);
      else this.warn(error);
    },
    handleHotUpdate({ file, server }) {
      if (norm(file) !== norm(CONTENT_FILE)) return;
      // Saved by the editor: it already shows this content, so don't hot-reload it (that would
      // re-run its start-up and hide the "Saved" message). Other open tabs update on refresh.
      if (Date.now() - ownContentWriteAt < 3000) return [];
      const { error } = loadContent();
      if (error) {
        server.ws.send({ type: "error", err: { message: error, stack: "" } });
        return [];
      }
      return undefined;
    },
    transformIndexHtml(html, ctx) {
      if (EDITOR_PAGE.test(ctx.path)) return html;
      const { data } = loadContent();
      if (!data) return html.replace("<!--app-head-->", "<title>Portfolio</title>").replace("<!--app-noscript-->", "");
      return html.replace("<!--app-head-->", headTags(data, base)).replace("<!--app-noscript-->", noscript(data));
    },
    generateBundle() {
      this.emitFile({
        type: "asset",
        fileName: "version.json",
        source: JSON.stringify({ commit: process.env.GITHUB_SHA ?? "local", builtAt: new Date().toISOString() }, null, 2),
      });
      this.emitFile({
        type: "asset",
        fileName: "robots.txt",
        source: `User-agent: *\nAllow: /\n${siteUrl ? `\nSitemap: ${siteUrl}/sitemap.xml\n` : ""}`,
      });
      if (siteUrl) {
        const today = new Date().toISOString().slice(0, 10);
        this.emitFile({
          type: "asset",
          fileName: "sitemap.xml",
          source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${siteUrl}/</loc><lastmod>${today}</lastmod></url>\n</urlset>\n`,
        });
      }
    },
  };
}

export default defineConfig(({ command, mode }) => ({
  base: command === "build" ? `${basePath}/` : "/",
  plugins: [react(), tailwindcss(), portfolio({ editor: mode === "editor" })],
  define: {
    __GITHUB_REPO__: JSON.stringify(detectRepo()),
    __SITE_URL__: JSON.stringify(siteUrl ? `${siteUrl}/` : ""),
  },
  build: {
    rollupOptions: {
      // Public site only. The editor (editor/index.html) is never built or deployed.
      input: { main: resolve(root, "index.html") },
    },
  },
}));
