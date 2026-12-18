import { createContext, useContext } from "react";
import type { AnyItem, Portfolio } from "../schema/portfolio";
import type { PendingMedia } from "../lib/idb";

export type Panel =
  | { kind: "item"; sectionId: string; itemId: string }
  /** A new item being filled in. It only joins the draft when you press Enter / "Add". */
  | { kind: "new-item"; sectionId: string; item: AnyItem }
  | { kind: "profile"; tab: "profile" | "contact" | "site" | "look" }
  | { kind: "sections"; focus?: string };

export type DialogKind = "token" | "github" | "publish" | "history" | "discard" | "custom-section";

export interface ConfirmOptions {
  title: string;
  message: string;
  confirmLabel: string;
  danger?: boolean;
}

/** Everything the editor's components need: the draft, whether editing is allowed, and actions. */
export interface AdminApi {
  draft: Portfolio;
  canEdit: boolean;
  /** Apply a change to a copy of the draft. */
  update(fn: (draft: Portfolio) => void): void;
  /** Opens an empty form for a new item; nothing is added to the page yet. */
  addItem(sectionId: string): void;
  /** Adds the finished new item to the draft and closes the form. */
  commitNewItem(sectionId: string, item: AnyItem): void;
  toggleItem(sectionId: string, itemId: string): void;
  deleteItem(sectionId: string, itemId: string): Promise<void>;
  reorderItems(sectionId: string, activeId: string, overId: string): void;
  openPanel(panel: Panel): void;
  closePanel(): void;
  openDialog(dialog: DialogKind): void;
  confirm(options: ConfirmOptions): Promise<boolean>;
  /** Keep a picked file until publish; returns its future path ("media/…"). */
  addMedia(file: File): Promise<string>;
  removeMedia(path: string): void;
  pendingMedia: ReadonlyMap<string, PendingMedia>;
}

export const AdminContext = createContext<AdminApi | null>(null);

export function useAdmin(): AdminApi {
  const api = useContext(AdminContext);
  if (!api) throw new Error("useAdmin must be used inside the editor");
  return api;
}
