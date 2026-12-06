import { useEffect, useId, useState, type FormEvent } from "react";
import type { IconType } from "react-icons";
import {
  LuArrowUpRight,
  LuChartNoAxesGantt,
  LuCircleCheck,
  LuCloudUpload,
  LuEye,
  LuEyeOff,
  LuGalleryHorizontal,
  LuKeyRound,
  LuLayoutGrid,
  LuList,
  LuListOrdered,
  LuLoaderCircle,
  LuLogOut,
  LuPencil,
  LuPlus,
  LuRefreshCw,
  LuRotateCcw,
  LuShieldCheck,
  LuTrash2,
  LuTriangleAlert,
} from "react-icons/lu";
import type { CustomLayout } from "../schema/portfolio";
import { CUSTOM_LAYOUTS } from "../schema/constants";
import type { Change, ChangeKind } from "../lib/diff";
import type { CommitSummary, RepoRef } from "../lib/github";
import { LAYOUT_LABELS } from "../lib/sections";
import { actionsUrl } from "../lib/site";
import { cn } from "../lib/cn";
import { Modal } from "../components/Modal";
import { CloseButton, ExternalLink } from "../components/ui";
import type { ConfirmOptions } from "./context";
import { TextField } from "./forms";

/* ------------------------------------------------------------------------ */
/* Confirm                                                                   */
/* ------------------------------------------------------------------------ */

export function ConfirmDialog({ options, onResult }: { options: ConfirmOptions | null; onResult: (ok: boolean) => void }) {
  const titleId = useId();
  return (
    <Modal open={options !== null} onClose={() => onResult(false)} labelledBy={titleId} size="sm">
      {options && (
        <div className="p-6">
          <h2 id={titleId} className="text-lg font-semibold">
            {options.title}
          </h2>
          <p className="mt-2 text-muted">{options.message}</p>
          <div className="mt-6 flex justify-end gap-2">
            <button type="button" onClick={() => onResult(false)} className="btn btn-ghost btn-sm" data-autofocus="">
              Cancel
            </button>
            <button
              type="button"
              onClick={() => onResult(true)}
              className={cn("btn btn-sm", options.danger ? "btn-danger" : "btn-primary")}
            >
              {options.confirmLabel}
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}

/* ------------------------------------------------------------------------ */
/* Add custom section                                                        */
/* ------------------------------------------------------------------------ */

const LAYOUT_INFO: Record<CustomLayout, { icon: IconType; text: string }> = {
  cards: { icon: LuLayoutGrid, text: "A grid of cards with optional images." },
  timeline: { icon: LuChartNoAxesGantt, text: "Dated entries on a vertical line." },
  list: { icon: LuList, text: "Compact rows, good for many small items." },
  gallery: { icon: LuGalleryHorizontal, text: "Image tiles that open full size." },
};

export function CustomSectionDialog({
  open,
  onClose,
  onCreate,
}: {
  open: boolean;
  onClose: () => void;
  onCreate: (title: string, layout: CustomLayout) => void;
}) {
  const titleId = useId();
  const [title, setTitle] = useState("");
  const [layout, setLayout] = useState<CustomLayout>("cards");

  useEffect(() => {
    if (open) {
      setTitle("");
      setLayout("cards");
    }
  }, [open]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onCreate(title.trim(), layout);
  };

  return (
    <Modal open={open} onClose={onClose} labelledBy={titleId} size="md">
      <form onSubmit={submit} className="flex min-h-0 flex-col">
        <div className="flex items-center justify-between gap-3 border-b border-line py-3 pr-3 pl-6">
          <h2 id={titleId} className="text-lg font-semibold">
            Add a custom section
          </h2>
          <CloseButton onClick={onClose} />
        </div>
        <div className="space-y-5 overflow-y-auto p-6">
          <TextField
            label="Section title"
            value={title}
            onChange={setTitle}
            placeholder="Awards, Volunteer work, Hackathons…"
            required
            autoFocus
          />
          <fieldset>
            <legend className="mb-2 text-sm font-medium">Layout</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {CUSTOM_LAYOUTS.map((l) => {
                const Icon = LAYOUT_INFO[l].icon;
                return (
                  <label
                    key={l}
                    className={cn(
                      "flex cursor-pointer gap-3 rounded-2xl border p-3 transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-ring",
                      layout === l ? "border-accent bg-pill" : "border-line hover:border-accent/50",
                    )}
                  >
                    <input
                      type="radio"
                      name="layout"
                      value={l}
                      checked={layout === l}
                      onChange={() => setLayout(l)}
                      className="sr-only"
                    />
                    <Icon className="mt-0.5 size-5 shrink-0 text-accent-text" aria-hidden="true" />
                    <span>
                      <span className="block font-medium">{LAYOUT_LABELS[l]}</span>
                      <span className="block text-xs text-muted">{LAYOUT_INFO[l].text}</span>
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>
        </div>
        <div className="flex justify-end gap-2 border-t border-line px-6 py-4">
          <button type="button" onClick={onClose} className="btn btn-ghost btn-sm">
            Cancel
          </button>
          <button type="submit" disabled={!title.trim()} className="btn btn-primary btn-sm">
            Create section
          </button>
        </div>
      </form>
    </Modal>
  );
}

/* ------------------------------------------------------------------------ */
/* Connect GitHub token                                                      */
/* ------------------------------------------------------------------------ */

export function TokenDialog({
  open,
  onClose,
  initialRepo,
  busy,
  error,
  onConnect,
}: {
  open: boolean;
  onClose: () => void;
  initialRepo: string;
  busy: boolean;
  error: string;
  onConnect: (token: string, repo: string, remember: boolean) => void;
}) {
  const titleId = useId();
  const tokenId = useId();
  const rememberId = useId();
  const [repo, setRepo] = useState(initialRepo);
  const [token, setToken] = useState("");
  const [remember, setRemember] = useState(true);

  useEffect(() => {
    if (open) {
      setRepo(initialRepo);
      setToken("");
    }
  }, [open, initialRepo]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (token.trim() && repo.trim()) onConnect(token.trim(), repo.trim(), remember);
  };

  return (
    <Modal open={open} onClose={onClose} labelledBy={titleId} size="md">
      <form onSubmit={submit} className="flex min-h-0 flex-col">
        <div className="flex items-center justify-between gap-3 border-b border-line py-3 pr-3 pl-6">
          <h2 id={titleId} className="flex items-center gap-2 text-lg font-semibold">
            <LuKeyRound className="size-5 text-accent-text" aria-hidden="true" />
            Connect GitHub
          </h2>
          <CloseButton onClick={onClose} />
        </div>
        <div className="space-y-5 overflow-y-auto p-6">
          <ol className="list-decimal space-y-1.5 pl-5 text-sm text-muted">
            <li>
              Open{" "}
              <ExternalLink href="https://github.com/settings/personal-access-tokens/new" className="link">
                GitHub → New fine-grained token
              </ExternalLink>
              .
            </li>
            <li>Repository access: “Only select repositories” → this portfolio repo.</li>
            <li>Permissions → Repository → Contents: “Read and write”.</li>
            <li>Generate, copy, and paste it below.</li>
          </ol>
          <TextField
            label="Repository"
            value={repo}
            onChange={setRepo}
            placeholder="your-username/your-repo"
            help="owner/name of the repo this site deploys from."
          />
          <div>
            <label htmlFor={tokenId} className="mb-1.5 block text-sm font-medium">
              Fine-grained token
            </label>
            <input
              id={tokenId}
              type="password"
              value={token}
              onChange={(e) => setToken(e.target.value)}
              autoComplete="off"
              spellCheck={false}
              placeholder="github_pat_…"
              data-autofocus=""
              aria-describedby={`${tokenId}-msg`}
              className="field font-mono"
            />
            <p id={`${tokenId}-msg`} className="mt-1.5 flex gap-1.5 text-xs text-muted">
              <LuShieldCheck className="mt-px size-3.5 shrink-0 text-success" aria-hidden="true" />
              {remember
                ? "Remembered in this browser on this computer until it expires or you disconnect. Only the editor can read it; it's never saved to the repo or logged."
                : "Kept only in this browser tab. It's never saved to the repo, never logged, and is gone when you close the tab."}
            </p>
          </div>
          <label htmlFor={rememberId} className="flex cursor-pointer items-start gap-3 text-sm">
            <input
              id={rememberId}
              type="checkbox"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
              className="mt-0.5 size-4 accent-[var(--accent)]"
            />
            <span>
              <span className="font-medium">Remember on this computer</span>
              <span className="block text-xs text-muted">
                Untick on a shared computer: anyone using this browser while the editor runs could publish with it.
              </span>
            </span>
          </label>
          {error && (
            <p role="alert" className="flex gap-2 rounded-2xl border border-danger/40 bg-danger/10 p-3 text-sm">
              <LuTriangleAlert className="mt-0.5 size-4 shrink-0 text-danger" aria-hidden="true" />
              {error}
            </p>
          )}
        </div>
        <div className="flex justify-end gap-2 border-t border-line px-6 py-4">
          <button type="button" onClick={onClose} className="btn btn-ghost btn-sm">
            Cancel
          </button>
          <button type="submit" disabled={busy || !token.trim() || !repo.trim()} className="btn btn-primary btn-sm">
            {busy && <LuLoaderCircle className="size-4 animate-spin" aria-hidden="true" />}
            {busy ? "Connecting…" : "Connect"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

/* ------------------------------------------------------------------------ */
/* GitHub connection: token status, check, renew                            */
/* ------------------------------------------------------------------------ */

const DAY = 24 * 60 * 60 * 1000;
/** Warn this many days before the token expires. */
export const TOKEN_WARN_DAYS = 7;

/** Whole days left (rounded up), or null when the token has no expiry date. */
export function tokenDaysLeft(expiresAt: string | null, now = Date.now()): number | null {
  if (!expiresAt) return null;
  return Math.ceil((Date.parse(expiresAt) - now) / DAY);
}

export function GitHubStatusDialog({
  open,
  onClose,
  repo,
  expiresAt,
  checkedAt,
  checking,
  error,
  onCheck,
  onReplace,
  replacing,
  onDisconnect,
  remembered,
}: {
  open: boolean;
  onClose: () => void;
  repo: RepoRef | null;
  expiresAt: string | null;
  checkedAt: number | null;
  checking: boolean;
  error: string;
  onCheck: () => void;
  onReplace: (token: string) => void;
  replacing: boolean;
  onDisconnect: () => void;
  /** The token is remembered on this computer (not just this tab). */
  remembered: boolean;
}) {
  const titleId = useId();
  const tokenId = useId();
  const [token, setToken] = useState("");
  useEffect(() => {
    if (open) setToken("");
  }, [open]);

  const days = tokenDaysLeft(expiresAt);
  const soon = days !== null && days <= TOKEN_WARN_DAYS;
  const date = expiresAt
    ? new Date(expiresAt).toLocaleString([], { dateStyle: "long", timeStyle: "short" })
    : "";
  const checked = checkedAt ? new Date(checkedAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) : "";

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (token.trim()) onReplace(token.trim());
  };

  return (
    <Modal open={open} onClose={onClose} labelledBy={titleId} size="md">
      <form onSubmit={submit} className="flex min-h-0 flex-col">
        <div className="flex items-center justify-between gap-3 border-b border-line py-3 pr-3 pl-6">
          <h2 id={titleId} className="flex items-center gap-2 text-lg font-semibold">
            <LuKeyRound className="size-5 text-accent-text" aria-hidden="true" />
            GitHub connection
          </h2>
          <CloseButton onClick={onClose} />
        </div>

        <div className="space-y-5 overflow-y-auto p-6">
          <div
            role="status"
            aria-live="polite"
            className={cn(
              "flex gap-3 rounded-2xl border p-4 text-sm",
              soon ? "border-warning/40 bg-warning/10" : "border-success/40 bg-success/10",
            )}
          >
            {soon ? (
              <LuTriangleAlert className="mt-0.5 size-5 shrink-0 text-warning" aria-hidden="true" />
            ) : (
              <LuCircleCheck className="mt-0.5 size-5 shrink-0 text-success" aria-hidden="true" />
            )}
            <div className="space-y-1">
              <p className="font-semibold">
                {days === null
                  ? "Connected. This token has no expiry date."
                  : soon
                    ? `Expires ${days <= 0 ? "today" : `in ${days} day${days === 1 ? "" : "s"}`}. Renew it soon.`
                    : `Connected. ${days} days left.`}
              </p>
              {repo && (
                <p className="text-muted">
                  Repository: <span className="font-mono">{`${repo.owner}/${repo.repo}`}</span>
                </p>
              )}
              {date && <p className="text-muted">Expires on {date}.</p>}
              {checked && <p className="text-muted">Last checked at {checked}.</p>}
              <p className="text-muted">
                {remembered
                  ? "Remembered on this computer. It's forgotten automatically when it expires, or when you disconnect."
                  : "Kept only in this tab. It's forgotten when you close the tab."}
              </p>
            </div>
          </div>

          <button type="button" onClick={onCheck} disabled={checking} className="btn btn-glass btn-sm">
            {checking ? (
              <LuLoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            ) : (
              <LuRefreshCw className="size-4" aria-hidden="true" />
            )}
            {checking ? "Checking with GitHub…" : "Check now"}
          </button>

          <div className="space-y-3 border-t border-line pt-5">
            <h3 className="font-semibold">Renew the token</h3>
            <ol className="list-decimal space-y-1.5 pl-5 text-sm text-muted">
              <li>
                Open{" "}
                <ExternalLink href="https://github.com/settings/personal-access-tokens" className="link">
                  your fine-grained tokens on GitHub
                </ExternalLink>
                .
              </li>
              <li>Click this token, then “Regenerate token” and pick a new expiry date.</li>
              <li>Copy the new token and paste it here.</li>
            </ol>
            <div>
              <label htmlFor={tokenId} className="mb-1.5 block text-sm font-medium">
                New token
              </label>
              <div className="flex gap-2">
                <input
                  id={tokenId}
                  type="password"
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  autoComplete="off"
                  spellCheck={false}
                  placeholder="github_pat_…"
                  className="field min-w-0 flex-1 font-mono"
                />
                <button type="submit" disabled={replacing || !token.trim()} className="btn btn-primary btn-sm shrink-0">
                  {replacing && <LuLoaderCircle className="size-4 animate-spin" aria-hidden="true" />}
                  {replacing ? "Checking…" : "Use new token"}
                </button>
              </div>
            </div>
          </div>

          {error && (
            <p role="alert" className="flex gap-2 rounded-2xl border border-danger/40 bg-danger/10 p-3 text-sm">
              <LuTriangleAlert className="mt-0.5 size-4 shrink-0 text-danger" aria-hidden="true" />
              {error}
            </p>
          )}
        </div>

        <div className="flex justify-between gap-2 border-t border-line px-6 py-4">
          <button type="button" onClick={onDisconnect} className="btn btn-ghost btn-sm text-danger">
            <LuLogOut className="size-4" aria-hidden="true" />
            Disconnect
          </button>
          <button type="button" onClick={onClose} className="btn btn-primary btn-sm">
            Done
          </button>
        </div>
      </form>
    </Modal>
  );
}

/* ------------------------------------------------------------------------ */
/* Publish                                                                   */
/* ------------------------------------------------------------------------ */

export type PublishState =
  | { phase: "idle" }
  | { phase: "committing"; step: string }
  | { phase: "deploying"; commitSha: string }
  | { phase: "live"; commitSha: string }
  | { phase: "timeout"; commitSha: string }
  | { phase: "conflict" }
  | { phase: "error"; message: string };

const KIND_ICON: Record<ChangeKind, { icon: IconType; className: string; label: string }> = {
  added: { icon: LuPlus, className: "text-success", label: "Added" },
  removed: { icon: LuTrash2, className: "text-danger", label: "Removed" },
  edited: { icon: LuPencil, className: "text-accent-text", label: "Edited" },
  reordered: { icon: LuListOrdered, className: "text-muted", label: "Reordered" },
  shown: { icon: LuEye, className: "text-success", label: "Shown" },
  hidden: { icon: LuEyeOff, className: "text-warning", label: "Hidden" },
  media: { icon: LuCloudUpload, className: "text-accent-text", label: "Upload" },
};

export function PublishDialog({
  open,
  onClose,
  changes,
  commitMessage,
  state,
  repo,
  siteUrl,
  onPublish,
  onReloadLatest,
  allowEmpty = false,
}: {
  open: boolean;
  onClose: () => void;
  changes: Change[];
  commitMessage: string;
  state: PublishState;
  repo: RepoRef | null;
  siteUrl: string;
  onPublish: () => void;
  onReloadLatest: () => void;
  /** Editor app: allow publishing with no unsaved edits (pushes anything saved but not pushed). */
  allowEmpty?: boolean;
}) {
  const titleId = useId();
  const working = state.phase === "committing";
  const groups = new Map<string, Change[]>();
  for (const c of changes) groups.set(c.area, [...(groups.get(c.area) ?? []), c]);

  const reviewing = state.phase === "idle" || state.phase === "error";

  return (
    <Modal open={open} onClose={working ? () => undefined : onClose} labelledBy={titleId} size="lg">
      <div className="flex items-center justify-between gap-3 border-b border-line py-3 pr-3 pl-6">
        <h2 id={titleId} className="text-lg font-semibold">
          {reviewing ? `Review ${changes.length} change${changes.length === 1 ? "" : "s"} before publishing` : "Publishing"}
        </h2>
        {!working && <CloseButton onClick={onClose} />}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-6" aria-live="polite">
        {reviewing && (
          <>
            {changes.length === 0 ? (
              <p className="text-muted">
                {allowEmpty
                  ? "No unsaved edits. Publishing sends anything you've saved but haven't pushed yet to GitHub."
                  : "Nothing to publish. Your draft matches the live site."}
              </p>
            ) : (
              <div className="space-y-6">
                {[...groups].map(([area, list]) => (
                  <section key={area} aria-label={area}>
                    <h3 className="eyebrow mb-2">{area}</h3>
                    <ul className="space-y-2">
                      {list.map((c) => {
                        const k = KIND_ICON[c.kind];
                        return (
                          <li key={c.key} className="rounded-2xl border border-line bg-subtle px-3 py-2.5">
                            <p className="flex gap-2.5 text-sm">
                              <k.icon className={cn("mt-0.5 size-4 shrink-0", k.className)} aria-hidden="true" />
                              <span>
                                <span className="sr-only">{k.label}: </span>
                                {c.summary}
                              </span>
                            </p>
                            {c.details.length > 0 && (
                              <ul className="mt-1.5 space-y-1 pl-7 text-xs text-muted">
                                {c.details.map((d, i) => (
                                  <li key={i}>• {d}</li>
                                ))}
                              </ul>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  </section>
                ))}
                <details className="rounded-2xl border border-line p-3 text-sm">
                  <summary className="font-medium">Commit message</summary>
                  <pre className="mt-3 overflow-x-auto font-mono text-xs whitespace-pre-wrap text-muted">{commitMessage}</pre>
                </details>
              </div>
            )}
            {state.phase === "error" && (
              <p role="alert" className="mt-5 flex gap-2 rounded-2xl border border-danger/40 bg-danger/10 p-3 text-sm">
                <LuTriangleAlert className="mt-0.5 size-4 shrink-0 text-danger" aria-hidden="true" />
                {state.message}
              </p>
            )}
          </>
        )}

        {state.phase === "committing" && (
          <p className="flex items-center gap-3">
            <LuLoaderCircle className="size-5 animate-spin text-accent-text" aria-hidden="true" />
            {state.step}
          </p>
        )}

        {state.phase === "deploying" && (
          <div className="space-y-3">
            <p className="flex items-center gap-2 font-medium">
              <LuCircleCheck className="size-5 text-success" aria-hidden="true" />
              Committed {state.commitSha.slice(0, 7)} to GitHub.
            </p>
            <p className="flex items-center gap-3 text-muted">
              <LuLoaderCircle className="size-5 animate-spin text-accent-text" aria-hidden="true" />
              GitHub Actions is rebuilding your site. This usually takes 1–3 minutes. You can close this and keep editing.
            </p>
            {repo && (
              <ExternalLink href={actionsUrl(repo)} className="link inline-flex items-center gap-1 text-sm">
                Watch the build
                <LuArrowUpRight className="size-4" aria-hidden="true" />
              </ExternalLink>
            )}
          </div>
        )}

        {state.phase === "live" && (
          <div className="space-y-4 text-center">
            <LuCircleCheck className="mx-auto size-12 text-success" aria-hidden="true" />
            <p className="text-xl font-semibold">Live ✓</p>
            <p className="text-muted">Your changes are on the public site.</p>
            {siteUrl && (
              <ExternalLink href={siteUrl} className="btn btn-primary">
                Open the live site
                <LuArrowUpRight className="size-4" aria-hidden="true" />
              </ExternalLink>
            )}
          </div>
        )}

        {state.phase === "timeout" && (
          <div className="space-y-3">
            <p className="flex gap-2 font-medium">
              <LuTriangleAlert className="mt-0.5 size-5 shrink-0 text-warning" aria-hidden="true" />
              Committed {state.commitSha.slice(0, 7)}, but the site hasn't updated yet.
            </p>
            <p className="text-muted">The build may still be running or may have failed. Check GitHub Actions for details.</p>
            {repo && (
              <ExternalLink href={actionsUrl(repo)} className="link inline-flex items-center gap-1 text-sm">
                Open GitHub Actions
                <LuArrowUpRight className="size-4" aria-hidden="true" />
              </ExternalLink>
            )}
          </div>
        )}

        {state.phase === "conflict" && (
          <div className="space-y-3">
            <p className="flex gap-2 font-medium">
              <LuTriangleAlert className="mt-0.5 size-5 shrink-0 text-warning" aria-hidden="true" />
              The published content changed on GitHub since you opened the editor.
            </p>
            <p className="text-muted">
              This happens if you published from another device or edited portfolio.json directly. Load the latest version; your
              draft is kept and the change list is recalculated against it.
            </p>
          </div>
        )}
      </div>

      <div className="flex flex-wrap justify-end gap-2 border-t border-line px-6 py-4">
        {reviewing && (
          <>
            <button type="button" onClick={onClose} className="btn btn-ghost btn-sm">
              Back to editing
            </button>
            <button type="button" onClick={onPublish} disabled={changes.length === 0 && !allowEmpty} className="btn btn-primary btn-sm">
              <LuCloudUpload className="size-4" aria-hidden="true" />
              {state.phase === "error"
                ? "Try again"
                : changes.length === 0
                  ? "Publish saved changes"
                  : `Confirm & publish ${changes.length} change${changes.length === 1 ? "" : "s"}`}
            </button>
          </>
        )}
        {state.phase === "conflict" && (
          <>
            <button type="button" onClick={onClose} className="btn btn-ghost btn-sm">
              Close
            </button>
            <button type="button" onClick={onReloadLatest} className="btn btn-primary btn-sm">
              <LuRotateCcw className="size-4" aria-hidden="true" />
              Load latest (keep my draft)
            </button>
          </>
        )}
        {(state.phase === "deploying" || state.phase === "live" || state.phase === "timeout") && (
          <button type="button" onClick={onClose} className="btn btn-glass btn-sm">
            Close
          </button>
        )}
      </div>
    </Modal>
  );
}

/* ------------------------------------------------------------------------ */
/* Version history                                                           */
/* ------------------------------------------------------------------------ */

function relativeTime(iso: string): string {
  const then = new Date(iso).getTime();
  if (!then) return "";
  const s = Math.round((Date.now() - then) / 1000);
  if (s < 60) return "just now";
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  const d = Math.round(h / 24);
  if (d < 30) return `${d} day${d === 1 ? "" : "s"} ago`;
  return new Date(iso).toLocaleDateString();
}

export function HistoryDialog({
  open,
  onClose,
  load,
  onRestore,
}: {
  open: boolean;
  onClose: () => void;
  load: () => Promise<CommitSummary[]>;
  onRestore: (commit: CommitSummary) => Promise<void>;
}) {
  const titleId = useId();
  const [commits, setCommits] = useState<CommitSummary[] | null>(null);
  const [error, setError] = useState("");
  const [restoring, setRestoring] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setCommits(null);
    setError("");
    load()
      .then((list) => !cancelled && setCommits(list))
      .catch((e: unknown) => !cancelled && setError(e instanceof Error ? e.message : "Couldn't load the history."));
    return () => {
      cancelled = true;
    };
  }, [open, load]);

  return (
    <Modal open={open} onClose={onClose} labelledBy={titleId} size="lg">
      <div className="flex items-center justify-between gap-3 border-b border-line py-3 pr-3 pl-6">
        <h2 id={titleId} className="text-lg font-semibold">
          Version history
        </h2>
        <CloseButton onClick={onClose} />
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-6" aria-live="polite">
        <p className="mb-5 text-sm text-muted">
          Every publish is a commit. Restoring loads that version into your draft; nothing changes on the live site until you
          review and publish it.
        </p>
        {error && (
          <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        )}
        {!commits && !error && (
          <p className="flex items-center gap-2 text-muted">
            <LuLoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            Loading…
          </p>
        )}
        {commits && commits.length === 0 && <p className="text-muted">No commits found for content/portfolio.json yet.</p>}
        {commits && commits.length > 0 && (
          <ol className="space-y-2">
            {commits.map((c, i) => (
              <li key={c.sha} className="flex flex-wrap items-center gap-3 rounded-2xl border border-line bg-subtle px-4 py-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{c.message.split("\n")[0]}</p>
                  <p className="mt-0.5 text-xs text-muted">
                    {relativeTime(c.date)} · {c.author} ·{" "}
                    <ExternalLink href={c.url} className="link font-mono">
                      {c.sha.slice(0, 7)}
                    </ExternalLink>
                  </p>
                </div>
                {i === 0 ? (
                  <span className="chip text-success">Current</span>
                ) : (
                  <button
                    type="button"
                    disabled={restoring !== null}
                    onClick={async () => {
                      setRestoring(c.sha);
                      try {
                        await onRestore(c);
                      } catch (e) {
                        setError(e instanceof Error ? e.message : "Couldn't restore that version.");
                      } finally {
                        setRestoring(null);
                      }
                    }}
                    className="btn btn-glass btn-sm"
                  >
                    {restoring === c.sha ? (
                      <LuLoaderCircle className="size-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <LuRotateCcw className="size-4" aria-hidden="true" />
                    )}
                    Restore
                  </button>
                )}
              </li>
            ))}
          </ol>
        )}
      </div>
    </Modal>
  );
}
