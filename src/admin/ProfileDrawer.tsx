import { useEffect, useId, useState } from "react";
import type { CSSProperties } from "react";
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { LuGripVertical, LuPlus, LuTrash2 } from "react-icons/lu";
import type { Portfolio, Social, SocialPlatform } from "../schema/portfolio";
import { EFFECTS, SOCIAL_PLATFORMS, effectOn, type EffectKey } from "../schema/constants";
import { PLATFORM_LABELS } from "../lib/sections";
import { newId } from "../lib/draft";
import { cn } from "../lib/cn";
import { Modal } from "../components/Modal";
import { CloseButton } from "../components/ui";
import { useAdmin } from "./context";
import { moveSocial } from "./ops";
import { SelectField, Switch, TextAreaField, TextField } from "./forms";
import { FileOrUrlField } from "./MediaField";
import { iconButtonClass } from "./editables";

type Tab = "profile" | "contact" | "site" | "look";

const TABS: Array<{ id: Tab; label: string }> = [
  { id: "profile", label: "Profile" },
  { id: "contact", label: "Contact & socials" },
  { id: "look", label: "Look & 3D" },
  { id: "site", label: "SEO & preview" },
];

export function ProfileDrawer({ open, tab }: { open: boolean; tab: Tab }) {
  const api = useAdmin();
  const titleId = useId();
  const tabsId = useId();
  const [current, setCurrent] = useState<Tab>(tab);
  useEffect(() => setCurrent(tab), [tab, open]);

  const d = api.draft;
  const set = (fn: (draft: Portfolio) => void) => api.update(fn);

  return (
    <Modal open={open} onClose={api.closePanel} labelledBy={titleId} variant="drawer">
      <div className="flex items-center justify-between gap-3 border-b border-line py-3 pr-3 pl-5">
        <h2 id={titleId} className="text-lg font-semibold">
          Profile & site
        </h2>
        <CloseButton onClick={api.closePanel} label="Close editor panel" />
      </div>

      <div role="tablist" aria-label="Profile settings" className="flex gap-1 overflow-x-auto border-b border-line px-3 py-2">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            id={`${tabsId}-${t.id}`}
            aria-selected={current === t.id}
            aria-controls={`${tabsId}-${t.id}-panel`}
            onClick={() => setCurrent(t.id)}
            className={cn(
              "min-h-10 shrink-0 rounded-full px-4 text-sm font-medium transition-colors pointer-coarse:min-h-11",
              current === t.id ? "bg-pill text-fg" : "text-muted hover:text-fg",
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div
        role="tabpanel"
        id={`${tabsId}-${current}-panel`}
        aria-labelledby={`${tabsId}-${current}`}
        className="flex-1 space-y-5 overflow-y-auto px-5 py-5"
      >
        {current === "profile" && (
          <>
            <TextField label="Name" required value={d.profile.name} onChange={(v) => set((x) => void (x.profile.name = v))} />
            <TextField
              label="Headline"
              value={d.profile.headline}
              onChange={(v) => set((x) => void (x.profile.headline = v))}
              placeholder="IT Student & Aspiring IT Professional"
            />
            <TextAreaField
              label="Intro"
              rows={3}
              value={d.profile.intro}
              onChange={(v) => set((x) => void (x.profile.intro = v))}
              help="Wrap words in {{ }} to make chips: {{web:web apps}}, {{ai:AI}}, {{Python}}. Icons: code, web, mobile, ai, ml, data, security, cloud, server, design, network, school, rocket, idea, bug, terminal. Tech names like {{Django}} show their logo."
            />
            <TextField
              label="Status (optional)"
              value={d.profile.status}
              onChange={(v) => set((x) => void (x.profile.status = v))}
              placeholder="e.g. Open to internships"
              help="Shown as a small green badge above your name. Leave empty to hide it."
            />
            <TextField label="Location" value={d.profile.location} onChange={(v) => set((x) => void (x.profile.location = v))} />
            <FileOrUrlField
              label="Photo"
              value={d.profile.avatar}
              onChange={(v) => set((x) => void (x.profile.avatar = v))}
              accept="image/png,image/jpeg,image/webp,image/avif"
              help="Square works best. Without a photo, your initials are shown."
            />
            <TextAreaField
              label="About text"
              rows={8}
              value={d.profile.about}
              onChange={(v) => set((x) => void (x.profile.about = v))}
              help="Leave a blank line between paragraphs."
            />
            <FileOrUrlField
              label="Résumé"
              value={d.profile.resumeUrl}
              onChange={(v) => set((x) => void (x.profile.resumeUrl = v))}
              accept="application/pdf"
              preview={false}
              help="Paste a link or upload a PDF."
            />
          </>
        )}

        {current === "contact" && (
          <>
            <TextAreaField
              label="Contact message"
              rows={2}
              value={d.contact.message}
              onChange={(v) => set((x) => void (x.contact.message = v))}
            />
            <TextField label="Email" type="email" value={d.contact.email} onChange={(v) => set((x) => void (x.contact.email = v))} />
            <TextField
              label="Phone"
              type="tel"
              value={d.contact.phone}
              onChange={(v) => set((x) => void (x.contact.phone = v))}
              help="Optional. Leave empty to keep it private."
            />
            <SocialsEditor socials={d.contact.socials} />
          </>
        )}

        {current === "look" && (
          <>
            <p className="text-sm text-muted">
              Switch the moving 3D pieces on or off. They already stay still for visitors who ask their device for reduced motion.
            </p>
            {EFFECTS.map((e) => (
              <Switch
                key={e.key}
                label={e.label}
                help={e.help}
                checked={effectOn(d.site.effects, e.key)}
                onChange={(on) => set((x) => setEffect(x, e.key, on))}
              />
            ))}
          </>
        )}

        {current === "site" && (
          <>
            <TextField
              label="Page title"
              value={d.site.title}
              onChange={(v) => set((x) => void (x.site.title = v))}
              help="Shown in the browser tab and search results."
            />
            <TextAreaField
              label="Search description"
              rows={3}
              maxHint={160}
              value={d.site.description}
              onChange={(v) => set((x) => void (x.site.description = v))}
              help="Used by Google and in link previews."
            />
            <FileOrUrlField
              label="Link preview image"
              value={d.site.ogImage}
              onChange={(v) => set((x) => void (x.site.ogImage = v))}
              accept="image/png,image/jpeg"
              help="1200 × 630 PNG or JPG shown when your link is shared. The default is public/og.png."
            />
          </>
        )}
      </div>

      <div className="flex justify-end border-t border-line px-5 py-4">
        <button type="button" onClick={api.closePanel} className="btn btn-primary btn-sm">
          Done
        </button>
      </div>
    </Modal>
  );
}

function SocialsEditor({ socials }: { socials: Social[] }) {
  const api = useAdmin();
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const onDragEnd = (e: DragEndEvent) => {
    if (e.over && e.active.id !== e.over.id) {
      const over = String(e.over.id);
      api.update((d) => moveSocial(d, String(e.active.id), over));
    }
  };

  return (
    <fieldset className="space-y-3">
      <legend className="mb-1 text-sm font-medium">Social links</legend>
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
        <SortableContext items={socials.map((s) => s.id)} strategy={verticalListSortingStrategy}>
          <ul className="space-y-3">
            {socials.map((s) => (
              <SocialRow key={s.id} social={s} />
            ))}
          </ul>
        </SortableContext>
      </DndContext>
      <button
        type="button"
        onClick={() =>
          api.update((d) =>
            void d.contact.socials.push({ id: newId("social"), platform: "github", label: "", url: "", visible: true }),
          )
        }
        className="btn btn-glass btn-sm"
      >
        <LuPlus className="size-4" aria-hidden="true" />
        Add link
      </button>
    </fieldset>
  );
}

function SocialRow({ social }: { social: Social }) {
  const api = useAdmin();
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition } = useSortable({ id: social.id });
  const style: CSSProperties = { transform: CSS.Transform.toString(transform), transition };
  const patch = (p: Partial<Social>) =>
    api.update((d) => {
      const s = d.contact.socials.find((x) => x.id === social.id);
      if (s) Object.assign(s, p);
    });
  const name = social.label.trim() || PLATFORM_LABELS[social.platform];

  return (
    <li ref={setNodeRef} style={style} className="rounded-2xl border border-line bg-subtle p-3">
      <div className="mb-3 flex items-center gap-1">
        <button
          ref={setActivatorNodeRef}
          type="button"
          {...attributes}
          {...listeners}
          aria-label={`Reorder ${name}`}
          className={cn(iconButtonClass(), "cursor-grab touch-none")}
        >
          <LuGripVertical className="size-4" aria-hidden="true" />
        </button>
        <span className="flex-1 truncate font-medium">{name}</span>
        <button
          type="button"
          onClick={async () => {
            const ok = await api.confirm({
              title: `Remove ${name}?`,
              message: "The link will be removed from your draft.",
              confirmLabel: "Remove",
              danger: true,
            });
            if (ok) api.update((d) => void (d.contact.socials = d.contact.socials.filter((x) => x.id !== social.id)));
          }}
          aria-label={`Remove ${name}`}
          className={iconButtonClass(true)}
        >
          <LuTrash2 className="size-4" aria-hidden="true" />
        </button>
      </div>
      <div className="space-y-3">
        <SelectField<SocialPlatform>
          label="Platform"
          value={social.platform}
          options={SOCIAL_PLATFORMS}
          labels={PLATFORM_LABELS}
          onChange={(v) => patch({ platform: v })}
        />
        <TextField label="URL" type="url" value={social.url} onChange={(v) => patch({ url: v })} placeholder="https://…" />
        <TextField
          label="Label (optional)"
          value={social.label}
          onChange={(v) => patch({ label: v })}
          placeholder={PLATFORM_LABELS[social.platform]}
        />
        <Switch label="Show on site" checked={social.visible} onChange={(v) => patch({ visible: v })} />
      </div>
    </li>
  );
}

/** On is the default, so switching an effect back on removes it from your content. */
function setEffect(draft: Portfolio, key: EffectKey, on: boolean) {
  const next = { ...(draft.site.effects ?? {}) };
  if (on) delete next[key];
  else next[key] = false;
  if (Object.keys(next).length === 0) delete draft.site.effects;
  else draft.site.effects = next;
}
