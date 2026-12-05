import { useId, useState, type FormEvent } from "react";
import { LuPlus, LuTrash2 } from "react-icons/lu";
import type { AnyItem, ItemSectionType, Portfolio, Video } from "../schema/portfolio";
import { PROFICIENCY } from "../schema/constants";
import { FIELD_LABELS, SECTION_META, itemLabel } from "../lib/sections";
import { Modal } from "../components/Modal";
import { CloseButton } from "../components/ui";
import { useAdmin } from "./context";
import { findItem, findItemSection, patchItem } from "./ops";
import { ComboField, LinesField, SelectField, Switch, TagsField, TextAreaField, TextField } from "./forms";
import { FileOrUrlField, VideoField } from "./MediaField";

/*
 * Edit one item in a side drawer. Every keystroke updates the draft, so the page
 * behind the drawer is a live preview. Nothing reaches GitHub until you publish.
 */

type Spec =
  | { key: string; kind: "text" | "url"; placeholder?: string; help?: string; required?: boolean }
  | { key: string; kind: "textarea"; rows?: number; placeholder?: string; help?: string }
  | { key: string; kind: "month" | "date"; help?: string }
  | { key: string; kind: "proficiency" }
  | { key: string; kind: "category" }
  | { key: string; kind: "tags"; placeholder?: string }
  | { key: string; kind: "lines"; placeholder?: string }
  | { key: string; kind: "toggle"; help?: string }
  | { key: string; kind: "video" }
  | { key: string; kind: "image"; help?: string };

const SPECS: Record<ItemSectionType, Spec[]> = {
  projects: [
    { key: "title", kind: "text", required: true, placeholder: "PhishGuard" },
    { key: "description", kind: "textarea", rows: 4, placeholder: "What it does, who it's for, what you learned." },
    { key: "role", kind: "text", placeholder: "e.g. Lead developer, ML engineer" },
    { key: "tech", kind: "tags", placeholder: "Python, Django, scikit-learn…" },
    { key: "video", kind: "video" },
    { key: "poster", kind: "image", help: "Shown before the video plays. A 16:9 screenshot works best." },
    { key: "repoUrl", kind: "url", placeholder: "https://github.com/you/project" },
    { key: "demoUrl", kind: "url", placeholder: "https://… (optional)" },
    { key: "date", kind: "month" },
    { key: "featured", kind: "toggle", help: "Featured projects get a wider card." },
  ],
  skills: [
    { key: "name", kind: "text", required: true, placeholder: "Python" },
    { key: "category", kind: "category" },
    { key: "proficiency", kind: "proficiency" },
  ],
  education: [
    { key: "degree", kind: "text", required: true, placeholder: "BS Information Technology" },
    { key: "school", kind: "text" },
    { key: "start", kind: "month" },
    { key: "end", kind: "month", help: "Leave empty if you're still studying here." },
    { key: "details", kind: "textarea", rows: 3, placeholder: "Honors, focus areas, relevant coursework" },
  ],
  experience: [
    { key: "role", kind: "text", required: true },
    { key: "org", kind: "text" },
    { key: "start", kind: "month" },
    { key: "end", kind: "month", help: "Leave empty if this is ongoing." },
    { key: "highlights", kind: "lines", placeholder: "Built …\nImproved …" },
  ],
  seminars: [
    { key: "title", kind: "text", required: true },
    { key: "organizer", kind: "text" },
    { key: "date", kind: "date" },
    { key: "location", kind: "text", placeholder: "City, or Online" },
    { key: "certificateUrl", kind: "url", placeholder: "https://… (optional)" },
  ],
  certifications: [
    { key: "name", kind: "text", required: true },
    { key: "issuer", kind: "text" },
    { key: "date", kind: "month" },
    { key: "credentialId", kind: "text" },
    { key: "url", kind: "url", placeholder: "https://… (optional)" },
  ],
  custom: [
    { key: "title", kind: "text", required: true },
    { key: "subtitle", kind: "text" },
    { key: "date", kind: "date" },
    { key: "description", kind: "textarea", rows: 4 },
    { key: "image", kind: "image" },
    { key: "url", kind: "url", placeholder: "https://… (optional)" },
  ],
};

/** Categories used by the other skills (not the one being edited, so half-typed names don't appear). */
function categories(d: Portfolio, sectionId: string, itemId: string): string[] {
  const s = findItemSection(d, sectionId);
  if (s?.type !== "skills") return [];
  return [...new Set(s.items.filter((i) => i.id !== itemId).map((i) => i.category.trim()).filter(Boolean))];
}

export function ItemDrawer({
  sectionId,
  itemId,
  newItem,
}: {
  sectionId: string | null;
  itemId: string | null;
  /** Set when adding: the not-yet-added item being filled in. */
  newItem: AnyItem | null;
}) {
  const api = useAdmin();
  const titleId = useId();
  const section = sectionId ? findItemSection(api.draft, sectionId) : undefined;
  const item = newItem ?? (section && itemId ? findItem(api.draft, section.id, itemId) : undefined);
  const open = Boolean(section && item);

  return (
    <Modal open={open} onClose={api.closePanel} labelledBy={titleId} variant="drawer">
      {section && item && (
        <ItemForm
          titleId={titleId}
          type={section.type}
          sectionId={section.id}
          sectionTitle={section.title}
          item={item}
          isNew={newItem !== null}
        />
      )}
    </Modal>
  );
}

function ItemForm({
  titleId,
  type,
  sectionId,
  sectionTitle,
  item,
  isNew,
}: {
  titleId: string;
  type: ItemSectionType;
  sectionId: string;
  sectionTitle: string;
  item: AnyItem;
  isNew: boolean;
}) {
  const api = useAdmin();
  const labels = FIELD_LABELS[type];
  const noun = SECTION_META[type].noun;
  const values = item as Record<string, unknown>;
  // Existing items change live on the page; a new item only changes the form until it's added.
  const set = (key: string, value: unknown) =>
    isNew
      ? api.openPanel({ kind: "new-item", sectionId, item: { ...item, [key]: value } as AnyItem })
      : api.update((d) => patchItem(d, sectionId, item.id, { [key]: value }));
  const str = (key: string) => (typeof values[key] === "string" ? (values[key] as string) : "");
  const arr = (key: string) => (Array.isArray(values[key]) ? (values[key] as string[]) : []);
  const [tried, setTried] = useState(false);
  let first = true;

  // Enter (or the Add / Done button) finishes the form.
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!isNew) {
      api.closePanel();
      return;
    }
    const missing = SPECS[type].some((spec) => "required" in spec && spec.required && !str(spec.key).trim());
    if (missing) {
      setTried(true);
      return;
    }
    // Tidy list fields (blank lines) before adding.
    const tidy: Record<string, unknown> = { ...values };
    for (const [key, v] of Object.entries(tidy)) {
      if (Array.isArray(v) && v.every((x) => typeof x === "string")) tidy[key] = v.map((x) => x.trim()).filter(Boolean);
    }
    api.commitNewItem(sectionId, tidy as AnyItem);
  };

  return (
    <form onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col">
      <div className="flex items-center justify-between gap-3 border-b border-line py-3 pr-3 pl-5">
        <div className="min-w-0">
          <p className="eyebrow text-[0.6875rem]">{sectionTitle}</p>
          <h2 id={titleId} className="truncate text-lg font-semibold">
            {isNew ? `New ${noun}` : itemLabel(type, item)}
          </h2>
        </div>
        <CloseButton onClick={api.closePanel} label="Close editor panel" />
      </div>

      <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5">
        <p className="text-xs text-muted">
          {isNew
            ? `Fill in the details, then press Enter or “Add ${noun}”. Nothing appears on the page until then.`
            : "Changes appear on the page instantly and are saved as a draft in this browser."}
        </p>
        {SPECS[type].map((spec) => {
          const label = labels[spec.key] ?? spec.key;
          const autoFocus = first;
          first = false;
          switch (spec.kind) {
            case "text":
            case "url":
              return (
                <TextField
                  key={spec.key}
                  label={label}
                  type={spec.kind}
                  value={str(spec.key)}
                  onChange={(v) => set(spec.key, v)}
                  placeholder={spec.placeholder}
                  help={spec.help}
                  required={spec.required}
                  showErrors={tried}
                  autoFocus={autoFocus}
                />
              );
            case "textarea":
              return (
                <TextAreaField
                  key={spec.key}
                  label={label}
                  rows={spec.rows}
                  value={str(spec.key)}
                  onChange={(v) => set(spec.key, v)}
                  placeholder={spec.placeholder}
                  help={spec.help}
                />
              );
            case "month":
            case "date":
              return (
                <TextField
                  key={spec.key}
                  label={label}
                  type={spec.kind}
                  value={str(spec.key)}
                  onChange={(v) => set(spec.key, v)}
                  help={spec.help}
                />
              );
            case "proficiency":
              return (
                <SelectField
                  key={spec.key}
                  label={label}
                  value={str(spec.key) as (typeof PROFICIENCY)[number]}
                  options={PROFICIENCY}
                  onChange={(v) => set(spec.key, v)}
                />
              );
            case "category":
              return (
                <ComboField
                  key={`${item.id}-${spec.key}`}
                  label={label}
                  value={str(spec.key)}
                  onChange={(v) => set(spec.key, v)}
                  suggestions={categories(api.draft, sectionId, item.id)}
                  placeholder="e.g. Programming Languages"
                  help="Skills are grouped by category. Pick one, or choose “+ New category…” to make one."
                />
              );
            case "tags":
              return (
                <TagsField
                  key={spec.key}
                  label={label}
                  value={arr(spec.key)}
                  onChange={(v) => set(spec.key, v)}
                  placeholder={spec.placeholder}
                />
              );
            case "lines":
              return (
                <LinesField
                  key={spec.key}
                  label={label}
                  value={arr(spec.key)}
                  onChange={(v) => set(spec.key, v)}
                  placeholder={spec.placeholder}
                />
              );
            case "toggle":
              return (
                <Switch
                  key={spec.key}
                  label={label}
                  checked={values[spec.key] === true}
                  onChange={(v) => set(spec.key, v)}
                  help={spec.help}
                />
              );
            case "video":
              return (
                <VideoField key={spec.key} value={(values[spec.key] as Video | null) ?? null} onChange={(v) => set(spec.key, v)} />
              );
            case "image":
              return (
                <FileOrUrlField
                  key={spec.key}
                  label={label}
                  value={str(spec.key)}
                  onChange={(v) => set(spec.key, v)}
                  accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
                  help={spec.help}
                />
              );
          }
        })}
      </div>

      <div className="space-y-4 border-t border-line px-5 py-4">
        <Switch
          label="Show on the public site"
          checked={item.visible}
          onChange={() => (isNew ? set("visible", !item.visible) : api.toggleItem(sectionId, item.id))}
          help={item.visible ? undefined : `Hidden ${noun}s stay in the editor but don't appear on your site.`}
        />
        <div className="flex items-center justify-between gap-3">
          {isNew ? (
            <button type="button" onClick={api.closePanel} className="btn btn-ghost btn-sm">
              Cancel
            </button>
          ) : (
            <button type="button" onClick={() => void api.deleteItem(sectionId, item.id)} className="btn btn-ghost btn-sm text-danger">
              <LuTrash2 className="size-4" aria-hidden="true" />
              Delete
            </button>
          )}
          <button type="submit" className="btn btn-primary btn-sm">
            {isNew && <LuPlus className="size-4" aria-hidden="true" />}
            {isNew ? `Add ${noun}` : "Done"}
          </button>
        </div>
      </div>
    </form>
  );
}
