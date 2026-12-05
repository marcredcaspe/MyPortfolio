import { useEffect, useId } from "react";
import type { CSSProperties } from "react";
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { LuEye, LuEyeOff, LuGripVertical, LuPlus, LuTrash2 } from "react-icons/lu";
import type { CustomLayout, Section } from "../schema/portfolio";
import { CUSTOM_LAYOUTS } from "../schema/constants";
import { LAYOUT_LABELS, SECTION_META } from "../lib/sections";
import { cn } from "../lib/cn";
import { Modal } from "../components/Modal";
import { CloseButton } from "../components/ui";
import { useAdmin } from "./context";
import { moveSection, removeSection } from "./ops";
import { iconButtonClass } from "./editables";

/** Reorder, rename, show/hide and delete sections; add custom ones. */
export function SectionsDrawer({ open, focus }: { open: boolean; focus?: string }) {
  const api = useAdmin();
  const titleId = useId();
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  useEffect(() => {
    if (!open || !focus) return;
    const t = window.setTimeout(() => {
      document.getElementById(`section-row-${focus}`)?.scrollIntoView({ block: "center" });
    }, 250);
    return () => window.clearTimeout(t);
  }, [open, focus]);

  const onDragEnd = (e: DragEndEvent) => {
    if (e.over && e.active.id !== e.over.id) {
      const over = String(e.over.id);
      api.update((d) => moveSection(d, String(e.active.id), over));
    }
  };

  return (
    <Modal open={open} onClose={api.closePanel} labelledBy={titleId} variant="drawer">
      <div className="flex items-center justify-between gap-3 border-b border-line py-3 pr-3 pl-5">
        <h2 id={titleId} className="text-lg font-semibold">
          Sections
        </h2>
        <CloseButton onClick={api.closePanel} label="Close sections panel" />
      </div>
      <div className="flex-1 space-y-4 overflow-y-auto px-5 py-5">
        <p className="text-sm text-muted">
          Drag to reorder (or focus a handle and use Space + arrow keys). Hidden sections stay here but don't appear on your
          site.
        </p>
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
          <SortableContext items={api.draft.sections.map((s) => s.id)} strategy={verticalListSortingStrategy}>
            <ul className="space-y-2">
              {api.draft.sections.map((s) => (
                <SectionRow key={s.id} section={s} highlighted={s.id === focus} />
              ))}
            </ul>
          </SortableContext>
        </DndContext>
        <button type="button" onClick={() => api.openDialog("custom-section")} className="btn btn-glass btn-sm w-full">
          <LuPlus className="size-4" aria-hidden="true" />
          Add custom section
        </button>
      </div>
      <div className="flex justify-end border-t border-line px-5 py-4">
        <button type="button" onClick={api.closePanel} className="btn btn-primary btn-sm">
          Done
        </button>
      </div>
    </Modal>
  );
}

function SectionRow({ section, highlighted }: { section: Section; highlighted: boolean }) {
  const api = useAdmin();
  const inputId = useId();
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: section.id });
  const style: CSSProperties = { transform: CSS.Transform.toString(transform), transition };
  const name = section.title || SECTION_META[section.type].label;
  const typeLabel = section.type === "custom" ? `Custom · ${LAYOUT_LABELS[section.layout]}` : SECTION_META[section.type].label;

  const patch = (fn: (s: Section) => void) =>
    api.update((d) => {
      const s = d.sections.find((x) => x.id === section.id);
      if (s) fn(s);
    });

  return (
    <li
      ref={setNodeRef}
      id={`section-row-${section.id}`}
      style={style}
      className={cn(
        "rounded-2xl border bg-subtle p-2",
        highlighted ? "border-accent" : "border-line",
        isDragging && "relative z-10 shadow-xl",
        !section.visible && "opacity-70",
      )}
    >
      <div className="flex items-center gap-1">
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
        <div className="min-w-0 flex-1">
          <label htmlFor={inputId} className="sr-only">
            Title of the {typeLabel} section
          </label>
          <input
            id={inputId}
            value={section.title}
            placeholder={SECTION_META[section.type].label}
            onChange={(e) => {
              const v = e.target.value;
              patch((s) => void (s.title = v));
            }}
            className="w-full rounded-lg bg-transparent px-2 py-1 font-medium outline-none focus:bg-subtle focus-visible:outline-2"
          />
          <p className="px-2 font-mono text-[0.6875rem] tracking-wide text-muted uppercase">{typeLabel}</p>
        </div>
        <button
          type="button"
          onClick={() => patch((s) => void (s.visible = !s.visible))}
          aria-label={section.visible ? `Hide ${name} section` : `Show ${name} section`}
          aria-pressed={!section.visible}
          title={section.visible ? "Hide from site" : "Show on site"}
          className={iconButtonClass()}
        >
          {section.visible ? <LuEye className="size-4" aria-hidden="true" /> : <LuEyeOff className="size-4 text-warning" aria-hidden="true" />}
        </button>
        {section.type === "custom" && (
          <button
            type="button"
            onClick={async () => {
              const ok = await api.confirm({
                title: `Delete the ${name} section?`,
                message: `This removes the section and its ${section.items.length} item(s) from your draft. You can still discard the draft to undo.`,
                confirmLabel: "Delete section",
                danger: true,
              });
              if (ok) api.update((d) => removeSection(d, section.id));
            }}
            aria-label={`Delete ${name} section`}
            className={iconButtonClass(true)}
          >
            <LuTrash2 className="size-4" aria-hidden="true" />
          </button>
        )}
      </div>
      {section.type === "custom" && (
        <div className="mt-2 flex flex-wrap gap-1 pl-10" role="radiogroup" aria-label={`Layout of ${name}`}>
          {CUSTOM_LAYOUTS.map((layout: CustomLayout) => (
            <button
              key={layout}
              type="button"
              role="radio"
              aria-checked={section.layout === layout}
              onClick={() => patch((s) => void (s.type === "custom" && (s.layout = layout)))}
              className={cn(
                "min-h-8 rounded-full px-3 text-xs font-medium transition-colors pointer-coarse:min-h-11",
                section.layout === layout ? "bg-gradient-accent text-white" : "border border-line text-muted hover:text-fg",
              )}
            >
              {LAYOUT_LABELS[layout]}
            </button>
          ))}
        </div>
      )}
    </li>
  );
}
