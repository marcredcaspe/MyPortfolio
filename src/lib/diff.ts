import type { AnyItem, ItemSection, Portfolio, Social, Video } from "../schema/portfolio";
import { EFFECTS, effectOn, hasItems } from "../schema/constants";
import {
  CONTACT_LABELS,
  FIELD_LABELS,
  LAYOUT_LABELS,
  PLATFORM_LABELS,
  PROFILE_LABELS,
  SECTION_META,
  SITE_LABELS,
  itemLabel,
} from "./sections";
import { VIDEO_KIND_LABEL } from "./video";
import { formatBytes } from "./media";

/*
 * Turns "published" vs "draft" into a readable list of changes for the publish
 * confirmation and the commit message, e.g.
 *   Added project: PhishGuard
 *   Edited Skills → Python: Proficiency Intermediate → Advanced
 *   Removed seminar: Cloud Basics
 *   Reordered Projects
 * Items are matched by their stable `id`, never by position.
 */

export type ChangeKind = "added" | "removed" | "edited" | "reordered" | "shown" | "hidden" | "media";

export interface Change {
  key: string;
  kind: ChangeKind;
  /** Where the change happened: a section title, "Profile", "Contact", "Site", "Sections", "Media". */
  area: string;
  summary: string;
  /** Extra lines when one item has several edited fields. */
  details: string[];
}

export interface PendingMediaInfo {
  path: string;
  name: string;
  size: number;
}

export interface DiffOptions {
  pendingMedia?: PendingMediaInfo[];
  restoredFrom?: string | null;
}

type Raw = Omit<Change, "key">;

export function diffPortfolio(prev: Portfolio, next: Portfolio, options: DiffOptions = {}): Change[] {
  const out: Raw[] = [];

  if (options.restoredFrom) {
    out.push({
      kind: "edited",
      area: "Version history",
      summary: `Restored version ${options.restoredFrom.slice(0, 7)} as the starting point`,
      details: [],
    });
  }

  diffFields(prev.site, next.site, SITE_LABELS, "Site settings", out);
  for (const e of EFFECTS) {
    const before = effectOn(prev.site.effects, e.key);
    const after = effectOn(next.site.effects, e.key);
    if (before !== after) {
      out.push({ kind: after ? "shown" : "hidden", area: "Look & 3D", summary: `${after ? "Turned on" : "Turned off"} ${e.label}`, details: [] });
    }
  }
  diffFields(prev.profile, next.profile, PROFILE_LABELS, "Profile", out);
  diffFields(
    { message: prev.contact.message, email: prev.contact.email, phone: prev.contact.phone },
    { message: next.contact.message, email: next.contact.email, phone: next.contact.phone },
    CONTACT_LABELS,
    "Contact",
    out,
  );
  diffSocials(prev.contact.socials, next.contact.socials, out);
  diffSections(prev, next, out);

  for (const media of options.pendingMedia ?? []) {
    out.push({ kind: "media", area: "Media", summary: `Upload ${media.name} (${formatBytes(media.size)}) → public/${media.path}`, details: [] });
  }

  return out.map((change, i) => ({ ...change, key: `${i}-${change.kind}-${change.area}` }));
}

/* ------------------------------------------------------------------------ */

function short(value: string): string {
  const s = value.trim().replace(/\s+/g, " ");
  if (!s) return "(empty)";
  return s.length > 48 ? `${s.slice(0, 47)}…` : s;
}

function isLongText(a: string, b: string): boolean {
  return a.includes("\n") || b.includes("\n") || a.length > 80 || b.length > 80;
}

function describeVideo(v: Video | null): string {
  if (!v) return "none";
  if (v.kind === "file") return `uploaded file (${v.src.split("/").pop()})`;
  return `${VIDEO_KIND_LABEL[v.kind]} link`;
}

function same(a: unknown, b: unknown): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

/** One readable line for a changed field, or null when it didn't change. */
function describeField(label: string, a: unknown, b: unknown): string | null {
  if (same(a, b)) return null;

  if (label === "Featured" && typeof a === "boolean" && typeof b === "boolean") {
    return b ? "Marked as featured" : "No longer featured";
  }
  if (label === "Video") {
    const va = (a ?? null) as Video | null;
    const vb = (b ?? null) as Video | null;
    const da = describeVideo(va);
    const db = describeVideo(vb);
    return da === db ? `Video replaced (${db})` : `Video: ${da} → ${db}`;
  }
  if (typeof a === "string" && typeof b === "string") {
    if (a.trim() === b.trim()) return null;
    if (isLongText(a, b)) return `${label} rewritten`;
    return `${label} ${short(a)} → ${short(b)}`;
  }
  if (typeof a === "boolean" && typeof b === "boolean") {
    return `${label} ${a ? "on" : "off"} → ${b ? "on" : "off"}`;
  }
  if (Array.isArray(a) && Array.isArray(b)) {
    const as = a.map((x) => String(x).trim()).filter(Boolean);
    const bs = b.map((x) => String(x).trim()).filter(Boolean);
    const added = bs.filter((x) => !as.includes(x));
    const removed = as.filter((x) => !bs.includes(x));
    if (added.length === 0 && removed.length === 0) {
      return as.join("\u0000") === bs.join("\u0000") ? null : `${label} reordered`;
    }
    const parts = [...added.map((x) => `+${short(x)}`), ...removed.map((x) => `−${short(x)}`)];
    return `${label} ${parts.join(", ")}`;
  }
  return `${label} changed`;
}

function diffFields(prev: Record<string, unknown>, next: Record<string, unknown>, labels: Record<string, string>, area: string, out: Raw[]) {
  for (const [key, label] of Object.entries(labels)) {
    const d = describeField(label, prev[key], next[key]);
    if (!d) continue;
    out.push({ kind: "edited", area, summary: `Edited ${area} → ${d}`, details: [] });
  }
}

function orderChanged(prevIds: string[], nextIds: string[]): boolean {
  const a = prevIds.filter((id) => nextIds.includes(id));
  const b = nextIds.filter((id) => prevIds.includes(id));
  return a.join("\u0000") !== b.join("\u0000");
}

function socialName(s: Social): string {
  return s.label.trim() || PLATFORM_LABELS[s.platform];
}

function diffSocials(prev: Social[], next: Social[], out: Raw[]) {
  const area = "Contact";
  const before = new Map(prev.map((s) => [s.id, s]));
  const after = new Set(next.map((s) => s.id));
  for (const s of next) {
    const old = before.get(s.id);
    if (!old) {
      out.push({ kind: "added", area, summary: `Added social link: ${socialName(s)}`, details: [] });
      continue;
    }
    if (old.visible !== s.visible) {
      out.push({ kind: s.visible ? "shown" : "hidden", area, summary: `${s.visible ? "Showed" : "Hid"} social link: ${socialName(s)}`, details: [] });
    }
    const details = [
      describeField("Platform", PLATFORM_LABELS[old.platform], PLATFORM_LABELS[s.platform]),
      describeField("Label", old.label, s.label),
      describeField("URL", old.url, s.url),
    ].filter((d): d is string => d !== null);
    if (details.length) {
      out.push({ kind: "edited", area, summary: `Edited social link: ${socialName(s)} (${details.join("; ")})`, details: [] });
    }
  }
  for (const s of prev) {
    if (!after.has(s.id)) out.push({ kind: "removed", area, summary: `Removed social link: ${socialName(s)}`, details: [] });
  }
  if (orderChanged(prev.map((s) => s.id), next.map((s) => s.id))) {
    out.push({ kind: "reordered", area, summary: "Reordered social links", details: [] });
  }
}

function sectionName(s: { title: string; type: keyof typeof SECTION_META }): string {
  return s.title.trim() || SECTION_META[s.type].label;
}

function diffSections(prev: Portfolio, next: Portfolio, out: Raw[]) {
  const before = new Map(prev.sections.map((s) => [s.id, s]));
  const after = new Set(next.sections.map((s) => s.id));

  for (const s of next.sections) {
    const old = before.get(s.id);
    const name = sectionName(s);
    if (!old) {
      const layout = s.type === "custom" ? ` (${LAYOUT_LABELS[s.layout]} layout)` : "";
      const details = hasItems(s) ? s.items.map((item) => `With ${SECTION_META[s.type].noun}: ${itemLabel(s.type, item)}`) : [];
      out.push({ kind: "added", area: "Sections", summary: `Added section: ${name}${layout}`, details });
      continue;
    }
    if (old.title.trim() !== s.title.trim()) {
      out.push({ kind: "edited", area: "Sections", summary: `Renamed section: ${sectionName(old)} → ${name}`, details: [] });
    }
    if (old.visible !== s.visible) {
      out.push({ kind: s.visible ? "shown" : "hidden", area: "Sections", summary: `${s.visible ? "Showed" : "Hid"} section: ${name}`, details: [] });
    }
    if (old.type === "custom" && s.type === "custom" && old.layout !== s.layout) {
      out.push({
        kind: "edited",
        area: name,
        summary: `Changed ${name} layout: ${LAYOUT_LABELS[old.layout]} → ${LAYOUT_LABELS[s.layout]}`,
        details: [],
      });
    }
    if (hasItems(old) && hasItems(s) && old.type === s.type) {
      diffItems(old, s, name, out);
    }
  }

  for (const s of prev.sections) {
    if (!after.has(s.id)) out.push({ kind: "removed", area: "Sections", summary: `Removed section: ${sectionName(s)}`, details: [] });
  }
  if (orderChanged(prev.sections.map((s) => s.id), next.sections.map((s) => s.id))) {
    out.push({ kind: "reordered", area: "Sections", summary: "Reordered sections", details: [] });
  }
}

function diffItems(prev: ItemSection, next: ItemSection, area: string, out: Raw[]) {
  const type = next.type;
  const noun = SECTION_META[type].noun;
  const labels = FIELD_LABELS[type];
  const before = new Map<string, AnyItem>(prev.items.map((i) => [i.id, i]));
  const after = new Set(next.items.map((i) => i.id));

  for (const item of next.items as AnyItem[]) {
    const label = itemLabel(type, item);
    const old = before.get(item.id);
    if (!old) {
      out.push({ kind: "added", area, summary: `Added ${noun}: ${label}${item.visible ? "" : " (hidden)"}`, details: [] });
      continue;
    }
    if (old.visible !== item.visible) {
      out.push({ kind: item.visible ? "shown" : "hidden", area, summary: `${item.visible ? "Showed" : "Hid"} ${noun}: ${label}`, details: [] });
    }
    const o = old as Record<string, unknown>;
    const n = item as Record<string, unknown>;
    const details = Object.entries(labels)
      .map(([key, fieldLabel]) => describeField(fieldLabel, o[key], n[key]))
      .filter((d): d is string => d !== null);
    if (details.length === 1) {
      out.push({ kind: "edited", area, summary: `Edited ${area} → ${label}: ${details[0]}`, details: [] });
    } else if (details.length > 1) {
      out.push({ kind: "edited", area, summary: `Edited ${area} → ${label} (${details.length} fields)`, details });
    }
  }

  for (const item of prev.items as AnyItem[]) {
    if (!after.has(item.id)) out.push({ kind: "removed", area, summary: `Removed ${noun}: ${itemLabel(type, item)}`, details: [] });
  }
  if (orderChanged(prev.items.map((i) => i.id), next.items.map((i) => i.id))) {
    out.push({ kind: "reordered", area, summary: `Reordered ${area}`, details: [] });
  }
}

/** Commit message: a short title line, then every change as a bullet. */
export function commitMessage(changes: Change[]): string {
  const title =
    changes.length === 1 ? `Update portfolio: ${changes[0].summary}` : `Update portfolio (${changes.length} changes)`;
  const firstLine = title.length > 72 ? `${title.slice(0, 71)}…` : title;
  const body = changes
    .map((c) => `- ${c.summary}${c.details.map((d) => `\n    - ${d}`).join("")}`)
    .join("\n");
  return `${firstLine}\n\n${body}\n\nPublished from the portfolio editor.`;
}
