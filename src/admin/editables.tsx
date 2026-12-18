import type { CSSProperties, ReactNode } from "react";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  rectSortingStrategy,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { LuBox, LuEye, LuEyeOff, LuGlobe, LuGripVertical, LuPencil, LuPlus, LuSettings2, LuTrash2, LuUser } from "react-icons/lu";
import type { AnyItem, Section } from "../schema/portfolio";
import { hasItems } from "../schema/constants";
import { SECTION_META, itemLabel } from "../lib/sections";
import { cn } from "../lib/cn";
import { itemClass, type ItemListProps } from "../components/editor-slot";
import { EditorHint } from "../components/ui";
import { useAdmin } from "./context";

/*
 * The editable versions of the shared slots (see components/editor-slot.tsx).
 * Drag-and-drop uses dnd-kit with both pointer and keyboard sensors:
 * focus a drag handle, press Space, move with the arrow keys, press Space again.
 */

const DND_ANNOUNCEMENTS = {
  draggable: "To reorder, press Space or Enter, use the arrow keys to move, then press Space or Enter again to drop. Press Escape to cancel.",
};

export function iconButtonClass(danger = false) {
  return cn(
    "flex size-9 shrink-0 items-center justify-center rounded-full transition-colors pointer-coarse:size-11",
    danger ? "text-danger hover:bg-danger/10" : "text-fg hover:bg-pill",
  );
}

function HiddenBadge() {
  return (
    <span className="chip pointer-events-none absolute -top-3 left-3 z-10 border-warning/50 bg-bg text-warning">
      <LuEyeOff className="size-3.5" aria-hidden="true" />
      Hidden
    </span>
  );
}

export function SortableItemList(props: ItemListProps<AnyItem>) {
  const api = useAdmin();
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const section = api.draft.sections.find((s) => s.id === props.sectionId);
  const type = section && hasItems(section) ? section.type : null;
  const Tag = props.as ?? "div";
  const ItemTag = props.as === "ul" || props.as === "ol" ? "li" : "div";
  const controls = props.controls ?? "overlay";

  if (!api.canEdit) {
    return (
      <Tag className={props.className}>
        {props.items.map((item) => (
          <ItemTag key={item.id} className={cn(itemClass(props.itemClassName, item), "relative")}>
            <div className={cn(controls === "inline" ? "flex min-w-0 flex-1" : "h-full", !item.visible && "opacity-55")}>
              {props.renderItem(item)}
            </div>
            {!item.visible && controls !== "inline" && <HiddenBadge />}
          </ItemTag>
        ))}
      </Tag>
    );
  }

  const onDragEnd = (e: DragEndEvent) => {
    if (e.over && e.active.id !== e.over.id) api.reorderItems(props.sectionId, String(e.active.id), String(e.over.id));
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={onDragEnd}
      accessibility={{ screenReaderInstructions: DND_ANNOUNCEMENTS }}
    >
      <SortableContext
        items={props.items.map((i) => i.id)}
        strategy={props.layout === "grid" ? rectSortingStrategy : verticalListSortingStrategy}
      >
        <Tag className={props.className}>
          {props.items.map((item) => (
            <SortableEntry
              key={item.id}
              as={ItemTag}
              item={item}
              sectionId={props.sectionId}
              label={type ? itemLabel(type, item) : "item"}
              className={itemClass(props.itemClassName, item)}
              controls={controls}
            >
              {props.renderItem(item)}
            </SortableEntry>
          ))}
        </Tag>
      </SortableContext>
    </DndContext>
  );
}

function SortableEntry({
  as: Tag,
  item,
  sectionId,
  label,
  className,
  controls,
  children,
}: {
  as: "li" | "div";
  item: AnyItem;
  sectionId: string;
  label: string;
  className?: string;
  controls: "overlay" | "inline";
  children: ReactNode;
}) {
  const api = useAdmin();
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: item.id });
  const style: CSSProperties = { transform: CSS.Transform.toString(transform), transition };
  const inline = controls === "inline";

  const buttons = (
    <div
      className={cn(
        "flex shrink-0 items-center gap-0.5",
        !inline && "glass-strong absolute -top-3 right-3 z-20 rounded-full p-1 shadow-lg",
      )}
    >
      <button
        ref={setActivatorNodeRef}
        type="button"
        {...attributes}
        {...listeners}
        aria-label={`Reorder ${label}`}
        title="Drag to reorder"
        className={cn(iconButtonClass(), "cursor-grab touch-none active:cursor-grabbing")}
      >
        <LuGripVertical className="size-4" aria-hidden="true" />
      </button>
      <button
        type="button"
        onClick={() => api.openPanel({ kind: "item", sectionId, itemId: item.id })}
        aria-label={`Edit ${label}`}
        title="Edit"
        className={iconButtonClass()}
      >
        <LuPencil className="size-4" aria-hidden="true" />
      </button>
      {!inline && (
        <>
          <button
            type="button"
            onClick={() => api.toggleItem(sectionId, item.id)}
            aria-label={item.visible ? `Hide ${label} from the site` : `Show ${label} on the site`}
            title={item.visible ? "Hide from site" : "Show on site"}
            className={iconButtonClass()}
          >
            {item.visible ? <LuEye className="size-4" aria-hidden="true" /> : <LuEyeOff className="size-4" aria-hidden="true" />}
          </button>
          <button
            type="button"
            onClick={() => void api.deleteItem(sectionId, item.id)}
            aria-label={`Delete ${label}`}
            title="Delete"
            className={iconButtonClass(true)}
          >
            <LuTrash2 className="size-4" aria-hidden="true" />
          </button>
        </>
      )}
    </div>
  );

  return (
    <Tag ref={setNodeRef} style={style} className={cn(className, "relative", isDragging && "z-30")}>
      {inline ? (
        <div className="flex items-center gap-2">
          <div className={cn("flex min-w-0 flex-1", !item.visible && "opacity-55")}>{children}</div>
          {!item.visible && (
            <span className="shrink-0 text-warning" title="Hidden on site">
              <LuEyeOff className="size-4" aria-hidden="true" />
              <span className="sr-only">Hidden on site</span>
            </span>
          )}
          {buttons}
        </div>
      ) : (
        <>
          <div className={cn("h-full", !item.visible && "opacity-55", isDragging && "opacity-80")}>{children}</div>
          {buttons}
          {!item.visible && <HiddenBadge />}
        </>
      )}
    </Tag>
  );
}

export function SectionToolbar({ section }: { section: Section }) {
  const api = useAdmin();
  const meta = SECTION_META[section.type];
  const empty = hasItems(section) && section.items.length === 0;

  if (!api.canEdit) {
    return !section.visible ? (
      <p className="chip mb-6 w-fit border-warning/50 text-warning">Hidden on site</p>
    ) : null;
  }

  return (
    <div className="mb-6 space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {!section.visible && (
          <span className="chip border-warning/50 text-warning">
            <LuEyeOff className="size-3.5" aria-hidden="true" />
            Hidden on site
          </span>
        )}
        {hasItems(section) && (
          <button type="button" onClick={() => api.addItem(section.id)} className="btn btn-primary btn-sm">
            <LuPlus className="size-4" aria-hidden="true" />
            Add {meta.noun}
          </button>
        )}
        {(section.type === "about" || section.type === "contact") && (
          <button
            type="button"
            onClick={() => api.openPanel({ kind: "profile", tab: section.type === "contact" ? "contact" : "profile" })}
            className="btn btn-primary btn-sm"
          >
            <LuPencil className="size-4" aria-hidden="true" />
            {section.type === "contact" ? "Edit contact & socials" : "Edit about text"}
          </button>
        )}
        <button
          type="button"
          onClick={() =>
            api.update((d) => {
              const s = d.sections.find((x) => x.id === section.id);
              if (s) s.visible = !s.visible;
            })
          }
          className="btn btn-glass btn-sm"
        >
          {section.visible ? <LuEyeOff className="size-4" aria-hidden="true" /> : <LuEye className="size-4" aria-hidden="true" />}
          {section.visible ? "Hide section" : "Show section"}
        </button>
        <button
          type="button"
          onClick={() => api.openPanel({ kind: "sections", focus: section.id })}
          className="btn btn-ghost btn-sm"
        >
          <LuSettings2 className="size-4" aria-hidden="true" />
          Section settings
        </button>
      </div>
      {empty && <EditorHint>No {meta.noun}s yet. Use “Add {meta.noun}” to create one.</EditorHint>}
    </div>
  );
}

export function HeroToolbar() {
  const api = useAdmin();
  if (!api.canEdit) return null;
  return (
    <div className="flex flex-wrap gap-2">
      <button type="button" onClick={() => api.openPanel({ kind: "profile", tab: "profile" })} className="btn btn-primary btn-sm">
        <LuUser className="size-4" aria-hidden="true" />
        Edit profile
      </button>
      <button type="button" onClick={() => api.openPanel({ kind: "profile", tab: "look" })} className="btn btn-glass btn-sm">
        <LuBox className="size-4" aria-hidden="true" />
        Look & 3D
      </button>
      <button type="button" onClick={() => api.openPanel({ kind: "profile", tab: "site" })} className="btn btn-glass btn-sm">
        <LuGlobe className="size-4" aria-hidden="true" />
        SEO & link preview
      </button>
    </div>
  );
}
