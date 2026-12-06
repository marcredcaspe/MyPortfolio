import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { LuKeyRound, LuX } from "react-icons/lu";
import content from "../../content/portfolio.json";
import { PortfolioSchema, formatIssues, type CustomLayout, type Portfolio } from "../schema/portfolio";
import { SECTION_META, itemLabel } from "../lib/sections";
import { commitMessage, diffPortfolio } from "../lib/diff";
import { clearDraft, loadDraft, saveDraft, slugify } from "../lib/draft";
import { deleteMedia, getAllMedia, putMedia, type PendingMedia } from "../lib/idb";
import { MediaResolverContext, resolvePublicPath } from "../lib/media";
import {
  CONTENT_PATH,
  ConflictError,
  GitHubError,
  connect as connectRepo,
  fileToBase64,
  getFile,
  gitBlobSha,
  listContentCommits,
  publishCommit,
  type CommitFile,
  type CommitSummary,
  type RepoRef,
} from "../lib/github";
import { detectedRepo, liveSiteUrl, parseRepo, rememberRepo, waitForDeploy } from "../lib/site";
import { LOCAL_MODE, checkToken, gitCheck, gitPublish, saveLocalContent, saveLocalMedia } from "../lib/local";
import { EditorContext, type EditorBindings } from "../components/editor-slot";
import { PortfolioView } from "../components/PortfolioView";
import { AdminContext, type AdminApi, type ConfirmOptions, type DialogKind, type Panel } from "./context";
import {
  addCustomSection,
  findItem,
  findItemSection,
  insertItem,
  moveItem,
  newItem,
  removeItem,
  sectionIdFor,
} from "./ops";
import { HeroToolbar, SectionToolbar, SortableItemList } from "./editables";
import { ItemDrawer } from "./ItemDrawer";
import { ProfileDrawer } from "./ProfileDrawer";
import { SectionsDrawer } from "./SectionsDrawer";
import { EditorBar } from "./EditorBar";
import {
  ConfirmDialog,
  CustomSectionDialog,
  HistoryDialog,
  PublishDialog,
  TokenDialog,
  type PublishState,
  GitHubStatusDialog,
} from "./dialogs";

/*
 * The editor. Same page as the public site, plus:
 *  - a draft that auto-saves to this browser (localStorage) and picked media (IndexedDB)
 *  - a GitHub token kept in sessionStorage, or remembered in this browser (localStorage on the
 *    editor's own localhost address) if you tick "Remember on this computer"
 *  - in the editor app (`npm run editor`): "Save" writes into this project folder, and "Publish"
 *    saves, commits and pushes with your own git login (no token), so laptop and GitHub always match
 *  - (a GitHub token is only used for Version history)
 */

const TOKEN_KEY = "portfolio.gh-token";
const BUNDLED: Portfolio = PortfolioSchema.parse(content);
const SAVED = loadDraft();

const clone = <T,>(value: T): T => structuredClone(value);
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const errorMessage = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong.");

function parseRemote(text: string): Portfolio {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    throw new Error("content/portfolio.json on GitHub isn't valid JSON. Fix it in the repo first.");
  }
  const result = PortfolioSchema.safeParse(json);
  if (!result.success) {
    throw new Error(`content/portfolio.json on GitHub doesn't match the schema:\n${formatIssues(result.error)}`);
  }
  return result.data;
}

/** "Remember on this computer": the token, its repo and expiry, in this browser only. */
const REMEMBER_KEY = "portfolio.gh-token.remembered";
interface RememberedToken {
  token: string;
  repo: string;
  expiresAt: string | null;
}
function loadRemembered(): RememberedToken | null {
  try {
    const v = JSON.parse(localStorage.getItem(REMEMBER_KEY) ?? "null") as RememberedToken | null;
    return v && typeof v.token === "string" && typeof v.repo === "string" ? v : null;
  } catch {
    return null;
  }
}
function saveRemembered(value: RememberedToken) {
  try {
    localStorage.setItem(REMEMBER_KEY, JSON.stringify(value));
  } catch {
    /* storage blocked: it just won't be remembered */
  }
}
function forgetRemembered() {
  try {
    localStorage.removeItem(REMEMBER_KEY);
  } catch {
    /* ignore */
  }
}

const sessionGet = (key: string) => {
  try {
    return sessionStorage.getItem(key);
  } catch {
    return null;
  }
};

export function EditorApp() {
  const [published, setPublished] = useState<Portfolio>(BUNDLED);
  const [publishedSha, setPublishedSha] = useState<string | null>(null);
  const [draft, setDraft] = useState<Portfolio>(() => (SAVED ? SAVED.data : clone(BUNDLED)));
  const [restoredFrom, setRestoredFrom] = useState<string | null>(SAVED?.restoredFrom ?? null);
  const [savedAt, setSavedAt] = useState<number | null>(SAVED?.savedAt ?? null);
  const [token, setToken] = useState<string | null>(null);
  const [repo, setRepo] = useState<RepoRef | null>(null);
  const [connecting, setConnecting] = useState(false);
  const [connectError, setConnectError] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [media, setMedia] = useState<Map<string, PendingMedia>>(() => new Map());
  const mediaUrls = useRef(new Map<string, string>());
  const [panel, setPanel] = useState<Panel | null>(null);
  const [dialog, setDialog] = useState<DialogKind | null>(null);
  const [confirmState, setConfirmState] = useState<{ options: ConfirmOptions; resolve: (ok: boolean) => void } | null>(null);
  const [publishState, setPublishState] = useState<PublishState>({ phase: "idle" });
  const deployAbort = useRef<AbortController | null>(null);

  const connected = token !== null && repo !== null;
  // Running as the local editor app: Save writes the files, Publish goes through git.
  const local = LOCAL_MODE;
  const canEdit = connected || LOCAL_MODE;
  const [saving, setSaving] = useState(false);
  const siteUrl = liveSiteUrl(repo ?? detectedRepo());
  // For the "Open GitHub Actions" link when publishing with git (no token connected).
  const localRepo = useMemo<RepoRef | null>(() => {
    const r = detectedRepo();
    return r ? { ...r, branch: "main" } : null;
  }, []);

  /* ---------------- Draft editing ---------------- */

  const update = useCallback((fn: (d: Portfolio) => void) => {
    setDraft((prev) => {
      const next = clone(prev);
      fn(next);
      return next;
    });
  }, []);

  // Auto-save the draft (only while connected, so the saved draft always knows which version it started from).
  useEffect(() => {
    if (!canEdit) return;
    const t = window.setTimeout(() => {
      const dirty = restoredFrom !== null || !same(draft, published);
      if (dirty) {
        const at = Date.now();
        if (saveDraft({ data: draft, baseSha: publishedSha, restoredFrom, savedAt: at })) setSavedAt(at);
      } else {
        clearDraft();
        setSavedAt(null);
      }
    }, 400);
    return () => window.clearTimeout(t);
  }, [draft, published, publishedSha, restoredFrom, canEdit]);

  /* ---------------- Pending media ---------------- */

  useEffect(() => {
    let cancelled = false;
    getAllMedia()
      .then((list) => {
        if (cancelled) return;
        const map = new Map<string, PendingMedia>();
        for (const m of list) {
          map.set(m.path, m);
          if (!mediaUrls.current.has(m.path)) mediaUrls.current.set(m.path, URL.createObjectURL(m.blob));
        }
        setMedia(map);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  const resolver = useCallback(
    (src: string) => mediaUrls.current.get(src) ?? resolvePublicPath(src),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- re-create when media changes so previews refresh
    [media],
  );

  const addMedia = useCallback(async (file: File) => {
    const ext = (/\.([a-z0-9]+)$/i.exec(file.name)?.[1] ?? "bin").toLowerCase();
    const base = slugify(file.name.replace(/\.[^.]+$/, ""));
    const path = `media/${base}-${Date.now().toString(36)}.${ext}`;
    const entry: PendingMedia = { path, name: file.name, size: file.size, type: file.type, blob: file };
    await putMedia(entry);
    mediaUrls.current.set(path, URL.createObjectURL(file));
    setMedia((prev) => new Map(prev).set(path, entry));
    return path;
  }, []);

  const removeMedia = useCallback((path: string) => {
    void deleteMedia(path);
    const url = mediaUrls.current.get(path);
    if (url) URL.revokeObjectURL(url);
    mediaUrls.current.delete(path);
    setMedia((prev) => {
      const next = new Map(prev);
      next.delete(path);
      return next;
    });
  }, []);

  const draftJson = useMemo(() => JSON.stringify(draft), [draft]);
  const referencedMedia = useMemo(
    () => [...media.values()].filter((m) => draftJson.includes(JSON.stringify(m.path))),
    [media, draftJson],
  );

  /* ---------------- Changes ---------------- */

  const changes = useMemo(
    () =>
      diffPortfolio(published, draft, {
        restoredFrom,
        pendingMedia: referencedMedia.map((m) => ({ path: m.path, name: m.name, size: m.size })),
      }),
    [published, draft, restoredFrom, referencedMedia],
  );
  const message = useMemo(() => commitMessage(changes), [changes]);

  /* ---------------- Confirm ---------------- */

  const confirm = useCallback(
    (options: ConfirmOptions) => new Promise<boolean>((resolve) => setConfirmState({ options, resolve })),
    [],
  );
  const onConfirmResult = (ok: boolean) => {
    confirmState?.resolve(ok);
    setConfirmState(null);
  };

  /* ---------------- GitHub connection ---------------- */

  // Token health: when it expires (from GitHub) and when we last asked.
  const [tokenInfo, setTokenInfo] = useState<{ expiresAt: string | null; checkedAt: number } | null>(null);
  const [checkingToken, setCheckingToken] = useState(false);
  const [githubError, setGithubError] = useState("");
  const [remembered, setRemembered] = useState(() => loadRemembered() !== null);

  /** `remember`: keep the token on this computer; leave it out to keep the current choice. */
  const connect = useCallback(async (tok: string, fullRepo: string, silent = false, remember?: boolean) => {
    const parsed = parseRepo(fullRepo);
    if (!parsed) {
      setConnectError("Enter the repository as owner/name, for example your-username/portfolio.");
      if (silent) setDialog("token");
      return;
    }
    setConnecting(true);
    setConnectError("");
    try {
      const { ref, file } = await connectRepo(tok, parsed.owner, parsed.repo);
      const remote = parseRemote(file.text);
      try {
        sessionStorage.setItem(TOKEN_KEY, tok);
      } catch {
        /* the token still works for this page load */
      }
      rememberRepo(`${ref.owner}/${ref.repo}`);
      setRepo(ref);
      setToken(tok);
      setPublishedSha(file.sha);
      setGithubError("");
      // In the editor app your project folder is the source of truth, so the token doesn't replace it.
      if (!LOCAL_MODE) {
        setPublished(remote);
        const existing = loadDraft();
        if (existing) {
          if (existing.baseSha && existing.baseSha !== file.sha) {
            setNotice("Your saved draft was started from an older published version. Check the change list carefully before publishing.");
          }
        } else {
          setDraft(clone(remote));
          setRestoredFrom(null);
        }
      }
      // Ask GitHub (through the local editor server) when this token expires.
      let expiresAt: string | null = null;
      if (LOCAL_MODE) {
        try {
          expiresAt = (await checkToken(tok, ref.owner, ref.repo)).expiresAt;
        } catch {
          /* unknown expiry */
        }
        setTokenInfo({ expiresAt, checkedAt: Date.now() });
      }
      const keep = remember ?? loadRemembered() !== null;
      if (keep) saveRemembered({ token: tok, repo: `${ref.owner}/${ref.repo}`, expiresAt });
      else forgetRemembered();
      setRemembered(keep);
      setDialog((d) => (d === "token" ? null : d));
    } catch (e) {
      setConnectError(errorMessage(e));
      if (e instanceof GitHubError && [401, 403, 404].includes(e.status)) {
        try {
          sessionStorage.removeItem(TOKEN_KEY);
        } catch {
          /* ignore */
        }
        // A remembered token that GitHub refuses is useless: forget it.
        if (loadRemembered()?.token === tok) {
          forgetRemembered();
          setRemembered(false);
        }
      }
      if (silent) setDialog("token");
    } finally {
      setConnecting(false);
    }
  }, []);

  // Reconnect automatically if this tab already has a token; otherwise offer to connect.
  useEffect(() => {
    const tok = sessionGet(TOKEN_KEY);
    const r = detectedRepo();
    const mem = loadRemembered();
    if (tok && r) void connect(tok, `${r.owner}/${r.repo}`, true);
    else if (mem && mem.expiresAt && Date.parse(mem.expiresAt) <= Date.now()) {
      forgetRemembered();
      setRemembered(false);
      setNotice(
        `Your remembered GitHub token expired on ${new Date(mem.expiresAt).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}. Click “Connect GitHub” to add a new one.`,
      );
    } else if (mem) void connect(mem.token, mem.repo, true, true);
    else if (LOCAL_MODE)
      setNotice(
        "Edit anything with the pencil, Add and eye buttons, or Profile and Sections in the top bar. Save writes into your project folder; Publish also commits and pushes it to GitHub with your git login.",
      );
    else setDialog("token");
  }, [connect]);

  /** The token stopped working (expired or deleted): forget it and go back to "Connect GitHub". */
  const expireToken = useCallback((expiredAt: string | null) => {
    try {
      sessionStorage.removeItem(TOKEN_KEY);
    } catch {
      /* ignore */
    }
    forgetRemembered();
    setRemembered(false);
    setToken(null);
    setTokenInfo(null);
    forgetRemembered();
    setRemembered(false);
    setDialog((d) => (d === "github" ? null : d));
    const when = expiredAt ? ` on ${new Date(expiredAt).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}` : "";
    const why = expiredAt && Date.parse(expiredAt) <= Date.now() ? `Your GitHub token expired${when}.` : "GitHub no longer accepts your token (it expired or was deleted).";
    setConnectError(`${why} Renew it on GitHub and paste the new one here.`);
    setNotice(`${why} Click “Connect GitHub” to add a new one. Save and Publish still work without it.`);
  }, []);

  /** "Check now": ask GitHub whether the token still works and when it expires. */
  const checkTokenNow = useCallback(async () => {
    if (!token || !repo) return;
    setCheckingToken(true);
    setGithubError("");
    try {
      const check = await checkToken(token, repo.owner, repo.repo);
      if (check.status === "invalid") expireToken(tokenInfo?.expiresAt ?? check.expiresAt);
      else if (check.status === "error") setGithubError(`GitHub answered with an error (HTTP ${check.httpStatus ?? "?"}). Try again in a moment.`);
      else {
        setTokenInfo({ expiresAt: check.expiresAt, checkedAt: Date.now() });
        const mem = loadRemembered();
        if (mem && mem.token === token) saveRemembered({ ...mem, expiresAt: check.expiresAt });
      }
    } catch (e) {
      setGithubError(errorMessage(e));
    } finally {
      setCheckingToken(false);
    }
  }, [token, repo, tokenInfo?.expiresAt, expireToken]);

  // When the expiry time arrives while the editor is open, switch back to "Connect GitHub".
  useEffect(() => {
    const at = tokenInfo?.expiresAt;
    if (!token || !at) return;
    const ms = Date.parse(at) - Date.now();
    if (ms <= 0) {
      expireToken(at);
      return;
    }
    const timer = window.setTimeout(() => expireToken(at), Math.min(ms, 2 ** 31 - 1));
    return () => window.clearTimeout(timer);
  }, [token, tokenInfo?.expiresAt, expireToken]);

  // Re-check with GitHub every 30 minutes (catches a token deleted on GitHub).
  useEffect(() => {
    if (!token || !LOCAL_MODE) return;
    const timer = window.setInterval(() => void checkTokenNow(), 30 * 60 * 1000);
    return () => window.clearInterval(timer);
  }, [token, checkTokenNow]);

  const disconnect = () => {
    try {
      sessionStorage.removeItem(TOKEN_KEY);
    } catch {
      /* ignore */
    }
    setToken(null);
    setTokenInfo(null);
    setDialog((d) => (d === "github" ? null : d));
    if (!LOCAL_MODE) setPanel(null);
    setNotice("Disconnected. The token was removed from this computer. Your draft is still saved in this browser.");
  };

  /* ---------------- Save locally (npm run editor) ---------------- */

  const saveLocally = async () => {
    const check = PortfolioSchema.safeParse(draft);
    if (!check.success) {
      setNotice(`Can't save yet:\n${formatIssues(check.error)}`);
      return;
    }
    setSaving(true);
    try {
      // Files first, so the content never points at a file that isn't there yet.
      for (const m of referencedMedia) await saveLocalMedia(m.path, m.blob);
      await saveLocalContent(`${JSON.stringify(draft, null, 2)}\n`);
      const files = referencedMedia.length;
      setPublished(clone(draft));
      setRestoredFrom(null);
      clearDraft();
      setSavedAt(null);
      // The files are in public/media now; keep the in-memory previews, drop the browser copies.
      for (const m of media.values()) void deleteMedia(m.path);
      setMedia(new Map());
      setNotice(
        `Saved to content/portfolio.json${files ? ` and ${files} file${files === 1 ? "" : "s"} to public/media` : ""}. ` +
          "Press Publish when you want it on the live site.",
      );
    } catch (e) {
      setNotice(errorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  /* ---------------- Publish ---------------- */

  useEffect(() => {
    if (publishState.phase !== "committing") return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [publishState.phase]);

  const openPublish = () => {
    setPublishState((s) => (s.phase === "committing" || s.phase === "deploying" ? s : { phase: "idle" }));
    setDialog("publish");
  };

  const publish = async () => {
    if (!token || !repo) return;
    const check = PortfolioSchema.safeParse(draft);
    if (!check.success) {
      setPublishState({ phase: "error", message: `Can't publish yet:\n${formatIssues(check.error)}` });
      return;
    }
    setPublishState({ phase: "committing", step: "Preparing files…" });
    try {
      const text = `${JSON.stringify(draft, null, 2)}\n`;
      const files: CommitFile[] = [{ path: CONTENT_PATH, text }];
      for (const m of referencedMedia) files.push({ path: `public/${m.path}`, base64: await fileToBase64(m.blob) });

      const { commitSha } = await publishCommit(token, repo, {
        files,
        message,
        expectedContentSha: publishedSha,
        onProgress: (step) => setPublishState({ phase: "committing", step }),
      });

      setPublished(clone(draft));
      setPublishedSha(await gitBlobSha(text));
      setRestoredFrom(null);
      setNotice(null);
      clearDraft();
      setSavedAt(null);
      // Media is on GitHub now. Keep in-memory previews until reload; drop the local copies.
      for (const m of media.values()) void deleteMedia(m.path);
      setMedia(new Map());

      setPublishState({ phase: "deploying", commitSha });
      deployAbort.current?.abort();
      const controller = new AbortController();
      deployAbort.current = controller;
      const result = await waitForDeploy(liveSiteUrl(repo), commitSha, controller.signal);
      if (!controller.signal.aborted) {
        setPublishState(result === "live" ? { phase: "live", commitSha } : { phase: "timeout", commitSha });
      }
    } catch (e) {
      if (e instanceof ConflictError) setPublishState({ phase: "conflict" });
      else setPublishState({ phase: "error", message: errorMessage(e) });
    }
  };

  /** Editor app: check GitHub, save into the folder, then commit + push with git. */
  const publishWithGit = async () => {
    const check = PortfolioSchema.safeParse(draft);
    if (!check.success) {
      setPublishState({ phase: "error", message: `Can't publish yet:\n${formatIssues(check.error)}` });
      return;
    }
    setPublishState({ phase: "committing", step: "Checking GitHub for newer changes…" });
    try {
      const { behind } = await gitCheck();
      if (behind > 0) {
        setPublishState({
          phase: "error",
          message:
            `GitHub has ${behind} newer commit${behind === 1 ? "" : "s"} that this laptop doesn't have. ` +
            "Nothing was changed. In a terminal in the portfolio folder, run: git pull — then refresh the editor and publish again.",
        });
        return;
      }

      setPublishState({ phase: "committing", step: "Saving files to your project folder…" });
      for (const m of referencedMedia) await saveLocalMedia(m.path, m.blob);
      await saveLocalContent(`${JSON.stringify(draft, null, 2)}\n`);
      setPublished(clone(draft));
      setRestoredFrom(null);
      clearDraft();
      setSavedAt(null);
      for (const m of media.values()) void deleteMedia(m.path);
      setMedia(new Map());

      setPublishState({ phase: "committing", step: "Committing and pushing to GitHub…" });
      const result = await gitPublish(changes.length > 0 ? message : "Update portfolio");
      if (result.nothing) {
        setPublishState({ phase: "idle" });
        setDialog(null);
        setNotice("Nothing new to publish: GitHub already has everything.");
        return;
      }

      setNotice(null);
      setPublishState({ phase: "deploying", commitSha: result.commit });
      deployAbort.current?.abort();
      const controller = new AbortController();
      deployAbort.current = controller;
      const outcome = siteUrl ? await waitForDeploy(siteUrl, result.commit, controller.signal) : "timeout";
      if (!controller.signal.aborted) {
        setPublishState(outcome === "live" ? { phase: "live", commitSha: result.commit } : { phase: "timeout", commitSha: result.commit });
      }
    } catch (e) {
      setPublishState({ phase: "error", message: errorMessage(e) });
    }
  };

  const reloadLatest = async () => {
    if (!token || !repo) return;
    try {
      const file = await getFile(token, repo, CONTENT_PATH);
      setPublished(parseRemote(file.text));
      setPublishedSha(file.sha);
      setPublishState({ phase: "idle" });
      setNotice("Loaded the latest published version. The change list now compares your draft against it.");
    } catch (e) {
      setPublishState({ phase: "error", message: errorMessage(e) });
    }
  };

  const closePublish = () => {
    setDialog(null);
    setPublishState((s) => (s.phase === "error" || s.phase === "conflict" ? { phase: "idle" } : s));
  };

  /* ---------------- History ---------------- */

  const loadHistory = useCallback(async (): Promise<CommitSummary[]> => {
    if (!token || !repo) throw new Error("Connect GitHub to see the history.");
    return listContentCommits(token, repo);
  }, [token, repo]);

  const restore = async (c: CommitSummary) => {
    if (!token || !repo) return;
    const ok = await confirm({
      title: "Restore this version into your draft?",
      message: `“${c.message.split("\n")[0]}” will replace your current draft. Unpublished edits will be lost. Nothing goes live until you publish.`,
      confirmLabel: "Restore into draft",
    });
    if (!ok) return;
    const file = await getFile(token, repo, CONTENT_PATH, c.sha);
    setDraft(parseRemote(file.text));
    setRestoredFrom(c.sha);
    setDialog(null);
    setNotice(`Restored version ${c.sha.slice(0, 7)} into your draft. Review the changes, then publish to make it live.`);
  };

  /* ---------------- Discard ---------------- */

  const discard = async () => {
    const ok = await confirm({
      title: "Discard your draft?",
      message: local
        ? "All unsaved changes and picked files will be thrown away, and the editor will match your project files again."
        : "All unpublished changes and picked files will be thrown away, and the editor will match the live site again.",
      confirmLabel: "Discard draft",
      danger: true,
    });
    if (!ok) return;
    setDraft(clone(published));
    setRestoredFrom(null);
    clearDraft();
    setSavedAt(null);
    for (const path of media.keys()) removeMedia(path);
    setNotice(null);
    setPanel(null);
  };

  /* ---------------- Custom sections ---------------- */

  const createCustomSection = (title: string, layout: CustomLayout) => {
    const id = sectionIdFor(title);
    update((d) => addCustomSection(d, id, title, layout));
    setDialog(null);
    setPanel(null);
    const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: smooth ? "smooth" : "auto" }), 350);
  };

  /* ---------------- API for editor components ---------------- */

  const api: AdminApi = useMemo(
    () => ({
      draft,
      canEdit,
      update,
      addItem: (sectionId) => {
        const section = findItemSection(draft, sectionId);
        if (!section) return;
        setPanel({ kind: "new-item", sectionId, item: newItem(section.type, draft, sectionId) });
      },
      commitNewItem: (sectionId, item) => {
        update((d) => insertItem(d, sectionId, item));
        setPanel(null);
      },
      toggleItem: (sectionId, itemId) =>
        update((d) => {
          const item = findItem(d, sectionId, itemId);
          if (item) item.visible = !item.visible;
        }),
      deleteItem: async (sectionId, itemId) => {
        const section = findItemSection(draft, sectionId);
        const item = findItem(draft, sectionId, itemId);
        if (!section || !item) return;
        const ok = await confirm({
          title: `Delete “${itemLabel(section.type, item)}”?`,
          message: `This removes the ${SECTION_META[section.type].noun} from your draft. Until you publish, “Discard draft” brings it back.`,
          confirmLabel: "Delete",
          danger: true,
        });
        if (!ok) return;
        update((d) => removeItem(d, sectionId, itemId));
        setPanel((p) => (p?.kind === "item" && p.itemId === itemId ? null : p));
      },
      reorderItems: (sectionId, activeId, overId) => update((d) => moveItem(d, sectionId, activeId, overId)),
      openPanel: setPanel,
      closePanel: () => setPanel(null),
      openDialog: setDialog,
      confirm,
      addMedia,
      removeMedia,
      pendingMedia: media,
    }),
    [draft, canEdit, update, confirm, addMedia, removeMedia, media],
  );

  const bindings: EditorBindings = useMemo(
    () => ({ ItemList: SortableItemList, SectionToolbar, HeroToolbar, canEdit }),
    [canEdit],
  );

  const initialRepo = (() => {
    const r = repo ?? detectedRepo();
    return r ? `${r.owner}/${r.repo}` : "";
  })();

  return (
    <AdminContext.Provider value={api}>
      <MediaResolverContext.Provider value={resolver}>
        <EditorContext.Provider value={bindings}>
          <EditorBar
            canEdit={canEdit}
            connected={connected}
            local={local}
            saving={saving}
            connecting={connecting}
            changes={changes.length}
            savedAt={savedAt}
            publish={publishState}
            siteUrl={siteUrl}
            onConnect={() => setDialog("token")}
            tokenExpiresAt={tokenInfo?.expiresAt ?? null}
            onGitHub={() => {
              setGithubError("");
              setDialog("github");
              void checkTokenNow();
            }}
            onDisconnect={disconnect}
            onSections={() => setPanel({ kind: "sections" })}
            onProfile={() => setPanel({ kind: "profile", tab: "profile" })}
            onHistory={() => setDialog("history")}
            onDiscard={() => void discard()}
            onSave={() => void saveLocally()}
            onPublish={openPublish}
          />
          <div aria-hidden="true" className="h-14" />

          <PortfolioView data={draft} belowEditorBar />

          <ItemDrawer
            sectionId={panel?.kind === "item" || panel?.kind === "new-item" ? panel.sectionId : null}
            itemId={panel?.kind === "item" ? panel.itemId : null}
            newItem={panel?.kind === "new-item" ? panel.item : null}
          />
          <ProfileDrawer open={panel?.kind === "profile"} tab={panel?.kind === "profile" ? panel.tab : "profile"} />
          <SectionsDrawer open={panel?.kind === "sections"} focus={panel?.kind === "sections" ? panel.focus : undefined} />

          <CustomSectionDialog open={dialog === "custom-section"} onClose={() => setDialog(null)} onCreate={createCustomSection} />
          <TokenDialog
            open={dialog === "token"}
            onClose={() => setDialog(null)}
            initialRepo={initialRepo}
            busy={connecting}
            error={connectError}
            onConnect={(tok, r, remember) => void connect(tok, r, false, remember)}
          />
          <PublishDialog
            open={dialog === "publish"}
            onClose={closePublish}
            changes={changes}
            commitMessage={message}
            state={publishState}
            repo={repo ?? localRepo}
            siteUrl={siteUrl}
            allowEmpty={LOCAL_MODE}
            onPublish={() => void (LOCAL_MODE ? publishWithGit() : publish())}
            onReloadLatest={() => void reloadLatest()}
          />
          <GitHubStatusDialog
            open={dialog === "github"}
            onClose={() => setDialog(null)}
            repo={repo}
            expiresAt={tokenInfo?.expiresAt ?? null}
            checkedAt={tokenInfo?.checkedAt ?? null}
            checking={checkingToken}
            error={githubError || connectError}
            onCheck={() => void checkTokenNow()}
            remembered={remembered}
            onReplace={(tok) => repo && void connect(tok, `${repo.owner}/${repo.repo}`, false, remembered)}
            replacing={connecting}
            onDisconnect={disconnect}
          />
          <HistoryDialog open={dialog === "history"} onClose={() => setDialog(null)} load={loadHistory} onRestore={restore} />
          <ConfirmDialog options={confirmState?.options ?? null} onResult={onConfirmResult} />

          <div className="pointer-events-none fixed inset-x-0 bottom-4 z-[70] flex flex-col items-center gap-2 px-4">
            {notice && (
              <div role="status" className="glass-strong pointer-events-auto flex max-w-xl items-start gap-3 rounded-2xl py-3 pr-2 pl-4 text-sm shadow-2xl">
                <p className="pt-1.5">{notice}</p>
                <button
                  type="button"
                  onClick={() => setNotice(null)}
                  aria-label="Dismiss message"
                  className="flex size-9 shrink-0 items-center justify-center rounded-full hover:bg-pill pointer-coarse:size-11"
                >
                  <LuX className="size-4" aria-hidden="true" />
                </button>
              </div>
            )}
            {!canEdit && !connecting && dialog !== "token" && (
              <div className="glass-strong pointer-events-auto flex flex-wrap items-center justify-center gap-3 rounded-2xl px-4 py-3 text-sm shadow-2xl">
                <span>View-only: connect your GitHub token to edit and publish.</span>
                <button type="button" onClick={() => setDialog("token")} className="btn btn-primary btn-sm">
                  <LuKeyRound className="size-4" aria-hidden="true" />
                  Connect GitHub
                </button>
              </div>
            )}
          </div>
        </EditorContext.Provider>
      </MediaResolverContext.Provider>
    </AdminContext.Provider>
  );
}
