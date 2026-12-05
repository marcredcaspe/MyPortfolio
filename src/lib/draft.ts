import { PortfolioSchema, type Portfolio } from "../schema/portfolio";

/*
 * Auto-saved draft, kept in this browser's localStorage so edits survive a refresh or a
 * closed tab. It's cleared when you publish or press "Discard draft".
 */

const KEY = "portfolio.draft.v1";

export interface SavedDraft {
  data: Portfolio;
  /** sha of the published content.json the draft started from (null if unknown). */
  baseSha: string | null;
  /** Set when the draft came from "Restore" in version history. */
  restoredFrom: string | null;
  savedAt: number;
}

export function loadDraft(): SavedDraft | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedDraft>;
    const data = PortfolioSchema.safeParse(parsed.data);
    if (!data.success) return null;
    return {
      data: data.data,
      baseSha: parsed.baseSha ?? null,
      restoredFrom: parsed.restoredFrom ?? null,
      savedAt: parsed.savedAt ?? Date.now(),
    };
  } catch {
    return null;
  }
}

export function saveDraft(draft: SavedDraft): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(draft));
    return true;
  } catch {
    return false;
  }
}

export function clearDraft() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* nothing to clear */
  }
}

/** Short random id for new items/sections, e.g. "project-k3x9q2". */
export function newId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${rand}`;
}

export function slugify(text: string): string {
  return (
    text
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40) || "item"
  );
}
