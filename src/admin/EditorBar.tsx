import { useEffect, useId, useRef, useState } from "react";
import type { IconType } from "react-icons";
import {
  LuArrowUpRight,
  LuCircleCheck,
  LuCloudUpload,
  LuEllipsis,
  LuHistory,
  LuKeyRound,
  LuLayers,
  LuLoaderCircle,
  LuLock,
  LuPencil,
  LuRotateCcw,
  LuSave,
  LuTriangleAlert,
  LuUser,
} from "react-icons/lu";
import { cn } from "../lib/cn";
import { TOKEN_WARN_DAYS, tokenDaysLeft } from "./dialogs";
import type { PublishState } from "./dialogs";

interface EditorBarProps {
  canEdit: boolean;
  /** A GitHub token is connected. */
  connected: boolean;
  /** Local mode (npm run dev, not connected): the main button saves to the project files. */
  local: boolean;
  saving: boolean;
  connecting: boolean;
  changes: number;
  savedAt: number | null;
  publish: PublishState;
  siteUrl: string;
  onConnect: () => void;
  onDisconnect: () => void;
  onSections: () => void;
  onProfile: () => void;
  onHistory: () => void;
  onDiscard: () => void;
  onPublish: () => void;
  /** When the connected token expires (ISO), or null. */
  tokenExpiresAt?: string | null;
  /** Opens the GitHub connection panel (status, check, renew). */
  onGitHub?: () => void;
  /** Editor app: write the draft into the project folder. */
  onSave?: () => void;
}

interface Action {
  label: string;
  icon: IconType;
  onClick?: () => void;
  href?: string;
  danger?: boolean;
  /** Extra classes for the icon (e.g. a status colour). */
  iconClass?: string;
}

/** "Connected to GitHub" (green), or a yellow warning in the last days before the token expires. */
function githubAction(expiresAt: string | null, onClick: () => void): Action {
  const days = tokenDaysLeft(expiresAt);
  if (days !== null && days <= TOKEN_WARN_DAYS) {
    return {
      label: `GitHub token expires ${days <= 0 ? "today" : `in ${days} day${days === 1 ? "" : "s"}`}`,
      icon: LuTriangleAlert,
      iconClass: "text-warning",
      onClick,
    };
  }
  return { label: "Connected to GitHub", icon: LuCircleCheck, iconClass: "text-success", onClick };
}

function Status({ canEdit, local, saving, connecting, changes, savedAt, publish, siteUrl, onPublish }: EditorBarProps) {
  const time = savedAt ? new Date(savedAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) : "";
  let icon: IconType = LuCircleCheck;
  let text = "";
  let tone = "text-muted";
  let spin = false;

  const publishing = publish.phase === "committing" || publish.phase === "deploying" || publish.phase === "timeout" || publish.phase === "live";
  if (local && !(publishing && !(publish.phase === "live" && changes > 0))) {
    if (saving) {
      icon = LuLoaderCircle;
      spin = true;
      text = "Saving…";
      tone = "text-accent-text";
    } else if (changes === 0) {
      icon = LuCircleCheck;
      text = "All saved";
      tone = "text-success";
    } else {
      icon = LuPencil;
      text = `${changes} unsaved`;
      tone = "text-fg";
    }
  } else if (publish.phase === "committing") {
    icon = LuLoaderCircle;
    spin = true;
    text = "Publishing…";
    tone = "text-accent-text";
  } else if (publish.phase === "deploying") {
    icon = LuLoaderCircle;
    spin = true;
    text = "Deploying…";
    tone = "text-accent-text";
  } else if (publish.phase === "live" && changes === 0) {
    icon = LuCircleCheck;
    text = "Live ✓";
    tone = "text-success";
  } else if (publish.phase === "timeout") {
    icon = LuTriangleAlert;
    text = "Check the build";
    tone = "text-warning";
  } else if (connecting) {
    icon = LuLoaderCircle;
    spin = true;
    text = "Connecting…";
  } else if (!canEdit) {
    icon = LuLock;
    text = "View-only";
  } else if (changes === 0) {
    icon = LuCircleCheck;
    text = "Up to date";
    tone = "text-success";
  } else {
    icon = LuPencil;
    text = `${changes} unpublished${time ? ` · saved ${time}` : ""}`;
    tone = "text-fg";
  }

  const Icon = icon;
  const content = (
    <>
      <Icon className={cn("size-4 shrink-0", spin && "animate-spin")} aria-hidden="true" />
      <span className="truncate">{text}</span>
    </>
  );
  const cls = cn("flex min-w-0 items-center gap-1.5 text-sm", tone);

  return (
    <div role="status" aria-live="polite" className="min-w-0">
      {publish.phase === "live" && changes === 0 && siteUrl ? (
        <a href={siteUrl} target="_blank" rel="noopener noreferrer" className={cn(cls, "hover:underline")}>
          {content}
          <LuArrowUpRight className="size-3.5 shrink-0" aria-hidden="true" />
        </a>
      ) : publish.phase === "deploying" || publish.phase === "timeout" ? (
        <button type="button" onClick={onPublish} className={cn(cls, "hover:underline")}>
          {content}
        </button>
      ) : (
        <p className={cls}>{content}</p>
      )}
    </div>
  );
}

export function EditorBar(props: EditorBarProps) {
  const { canEdit, connected, local, saving, changes, publish, siteUrl } = props;
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();
  const busy = saving || publish.phase === "committing";

  const actions: Action[] = [
    ...(canEdit
      ? [
          { label: "Sections", icon: LuLayers, onClick: props.onSections },
          { label: "Profile", icon: LuUser, onClick: props.onProfile },
          ...(connected ? [{ label: "History", icon: LuHistory, onClick: props.onHistory }] : []),
        ]
      : []),
    ...(canEdit && changes > 0 ? [{ label: "Discard draft", icon: LuRotateCcw, onClick: props.onDiscard, danger: true }] : []),
    ...(siteUrl ? [{ label: "View site", icon: LuArrowUpRight, href: siteUrl }] : []),
    connected ? githubAction(props.tokenExpiresAt ?? null, props.onGitHub ?? props.onDisconnect) : { label: "Connect GitHub", icon: LuKeyRound, onClick: props.onConnect },
  ];

  useEffect(() => {
    if (!menuOpen) return;
    const onDown = (e: PointerEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  const renderAction = (a: Action, inMenu: boolean) => {
    const cls = cn(
      inMenu ? "flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-sm" : "btn btn-ghost btn-sm",
      inMenu && "hover:bg-pill",
      a.danger && "text-danger",
    );
    const inner = (
      <>
        <a.icon className={cn("size-4 shrink-0", a.iconClass)} aria-hidden="true" />
        {a.label}
      </>
    );
    return a.href ? (
      <a key={a.label} href={a.href} target="_blank" rel="noopener noreferrer" className={cls} onClick={() => setMenuOpen(false)}>
        {inner}
      </a>
    ) : (
      <button
        key={a.label}
        type="button"
        className={cls}
        onClick={() => {
          setMenuOpen(false);
          a.onClick?.();
        }}
      >
        {inner}
      </button>
    );
  };

  return (
    <div className="glass-strong fixed inset-x-0 top-0 z-[60] h-14 rounded-none border-x-0 border-t-0">
      <div className="mx-auto flex h-full max-w-7xl items-center gap-3 px-3 sm:px-4">
        <span className="flex shrink-0 items-center gap-2 font-display font-semibold">
          <span className="flex size-8 items-center justify-center rounded-lg bg-gradient-accent text-white">
            <LuPencil className="size-4" aria-hidden="true" />
          </span>
          <span className="hidden sm:inline">Editor</span>
        </span>
        <Status {...props} />

        <div className="ml-auto flex shrink-0 items-center gap-1">
          <nav aria-label="Editor" className="hidden items-center gap-0.5 lg:flex">
            {actions.map((a) => renderAction(a, false))}
          </nav>

          <div ref={menuRef} className="relative lg:hidden">
            <button
              ref={menuButtonRef}
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              aria-expanded={menuOpen}
              aria-controls={menuId}
              aria-label="More editor actions"
              className="flex size-10 items-center justify-center rounded-full hover:bg-pill pointer-coarse:size-11"
            >
              <LuEllipsis className="size-5" aria-hidden="true" />
            </button>
            {menuOpen && (
              <div id={menuId} className="glass-strong absolute top-full right-0 mt-2 w-56 rounded-2xl p-1.5">
                {actions.map((a) => renderAction(a, true))}
              </div>
            )}
          </div>

          {canEdit && local && props.onSave && (
            <button
              type="button"
              onClick={props.onSave}
              disabled={busy}
              aria-label={changes > 0 ? `Save ${changes} change${changes === 1 ? "" : "s"} to the project folder` : "Save to the project folder"}
              className="btn btn-ghost btn-sm"
            >
              <LuSave className="size-4" aria-hidden="true" />
              <span className="hidden min-[420px]:inline">Save</span>
            </button>
          )}
          {canEdit && (
            <button
              type="button"
              onClick={props.onPublish}
              disabled={busy}
              aria-label={changes > 0 ? `Publish ${changes} change${changes === 1 ? "" : "s"}` : "Publish"}
              className="btn btn-primary btn-sm"
            >
              <LuCloudUpload className="size-4" aria-hidden="true" />
              <span className="hidden min-[420px]:inline">Publish</span>
              {changes > 0 && (
                <span aria-hidden="true" className="rounded-full bg-white/20 px-1.5 text-xs">
                  {changes}
                </span>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
