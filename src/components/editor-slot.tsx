import { createContext, useContext, type ComponentType, type ReactNode } from "react";
import { motion } from "framer-motion";
import type { AnyItem, Section } from "../schema/portfolio";
import { fadeUp, stagger, VIEWPORT } from "../lib/motion";

/*
 * The public site and the editor render the SAME section components. The only
 * difference: inside the editor app, an EditorContext is provided, and these slots switch
 * to their editable versions (drag handles, edit/show/hide/delete controls,
 * section toolbars). The public bundle never imports the editor code.
 */

export interface ItemListProps<T extends AnyItem> {
  sectionId: string;
  items: T[];
  /** Grid layouts reorder in two dimensions; lists reorder vertically. */
  layout: "grid" | "list";
  /** Where editor controls go: floating over the card, or inline at the end of a compact row. */
  controls?: "overlay" | "inline";
  as?: "ul" | "ol" | "div";
  className?: string;
  itemClassName?: string | ((item: T) => string);
  renderItem(item: T): ReactNode;
}

export interface EditorBindings {
  ItemList: ComponentType<ItemListProps<AnyItem>>;
  SectionToolbar: ComponentType<{ section: Section }>;
  HeroToolbar: ComponentType<Record<string, never>>;
  canEdit: boolean;
}

export const EditorContext = createContext<EditorBindings | null>(null);

export function useEditor(): EditorBindings | null {
  return useContext(EditorContext);
}

export function itemClass<T extends AnyItem>(itemClassName: ItemListProps<T>["itemClassName"], item: T): string | undefined {
  return typeof itemClassName === "function" ? itemClassName(item) : itemClassName;
}

/** Renders a section's items. Public site: visible items with a staggered reveal. Editor: sortable + controls. */
export function ItemList<T extends AnyItem>(props: ItemListProps<T>) {
  const editor = useEditor();
  if (editor) {
    const Editable = editor.ItemList;
    return <Editable {...(props as unknown as ItemListProps<AnyItem>)} />;
  }
  const items = props.items.filter((item) => item.visible);
  const reveal = { className: props.className, variants: stagger(), initial: "hidden", whileInView: "show", viewport: VIEWPORT };

  if (props.as === "ul" || props.as === "ol") {
    const children = items.map((item) => (
      <motion.li key={item.id} variants={fadeUp} className={itemClass(props.itemClassName, item)}>
        {props.renderItem(item)}
      </motion.li>
    ));
    return props.as === "ol" ? <motion.ol {...reveal}>{children}</motion.ol> : <motion.ul {...reveal}>{children}</motion.ul>;
  }

  return (
    <motion.div {...reveal}>
      {items.map((item) => (
        <motion.div key={item.id} variants={fadeUp} className={itemClass(props.itemClassName, item)}>
          {props.renderItem(item)}
        </motion.div>
      ))}
    </motion.div>
  );
}
