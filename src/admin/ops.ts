import type { AnyItem, CustomLayout, ItemSection, ItemSectionType, Portfolio, Section, Social } from "../schema/portfolio";
import { hasItems } from "../schema/constants";
import { newId, slugify } from "../lib/draft";

/*
 * Pure edits on a draft. The editor clones the draft, applies one of these, and
 * sets the result, so every change is a fresh object (easy to diff and to undo by discarding).
 */

export function findSection(d: Portfolio, id: string): Section | undefined {
  return d.sections.find((s) => s.id === id);
}

export function findItemSection(d: Portfolio, id: string): ItemSection | undefined {
  const s = findSection(d, id);
  return s && hasItems(s) ? s : undefined;
}

export function findItem(d: Portfolio, sectionId: string, itemId: string): AnyItem | undefined {
  return (findItemSection(d, sectionId)?.items as AnyItem[] | undefined)?.find((i) => i.id === itemId);
}

export function newItem(type: ItemSectionType, d: Portfolio, sectionId: string): AnyItem {
  const base = { visible: true };
  switch (type) {
    case "skills": {
      const section = findItemSection(d, sectionId);
      const firstCategory = section?.type === "skills" ? (section.items[0]?.category ?? "") : "";
      return { ...base, id: newId("skill"), name: "", category: firstCategory, proficiency: "Intermediate" };
    }
    case "education":
      return { ...base, id: newId("education"), school: "", degree: "", start: "", end: "", details: "" };
    case "seminars":
      return { ...base, id: newId("seminar"), title: "", organizer: "", date: "", location: "", certificateUrl: "" };
    case "certifications":
      return { ...base, id: newId("certification"), name: "", issuer: "", date: "", credentialId: "", url: "" };
    case "experience":
      return { ...base, id: newId("experience"), role: "", org: "", start: "", end: "", highlights: [] };
    case "projects":
      return {
        ...base,
        id: newId("project"),
        title: "",
        description: "",
        role: "",
        tech: [],
        video: null,
        poster: "",
        repoUrl: "",
        demoUrl: "",
        date: "",
        featured: false,
      };
    case "custom":
      return { ...base, id: newId("item"), title: "", subtitle: "", date: "", description: "", image: "", url: "" };
  }
}

/** New items go first so they're right under the "Add" button. */
/**
 * New items go first, except skills: those go after the last skill in the same category
 * (or at the end for a new category), so the category groups keep their order.
 */
export function insertItem(d: Portfolio, sectionId: string, item: AnyItem) {
  const s = findItemSection(d, sectionId);
  if (!s) return;
  const items = s.items as AnyItem[];
  if (s.type === "skills" && "category" in item) {
    const category = item.category.trim();
    let at = -1;
    s.items.forEach((other, i) => {
      if (other.category.trim() === category) at = i;
    });
    items.splice(at === -1 ? items.length : at + 1, 0, item);
    return;
  }
  items.unshift(item);
}

export function patchItem(d: Portfolio, sectionId: string, itemId: string, patch: Record<string, unknown>) {
  const item = findItem(d, sectionId, itemId);
  if (item) Object.assign(item, patch);
}

export function removeItem(d: Portfolio, sectionId: string, itemId: string) {
  const s = findItemSection(d, sectionId);
  if (!s) return;
  const items = s.items as AnyItem[];
  const i = items.findIndex((it) => it.id === itemId);
  if (i >= 0) items.splice(i, 1);
}

function move<T extends { id: string }>(list: T[], activeId: string, overId: string) {
  const from = list.findIndex((x) => x.id === activeId);
  const to = list.findIndex((x) => x.id === overId);
  if (from < 0 || to < 0 || from === to) return;
  const [moved] = list.splice(from, 1);
  list.splice(to, 0, moved);
}

export function moveItem(d: Portfolio, sectionId: string, activeId: string, overId: string) {
  const s = findItemSection(d, sectionId);
  if (s) move(s.items as AnyItem[], activeId, overId);
}

export function moveSection(d: Portfolio, activeId: string, overId: string) {
  move(d.sections, activeId, overId);
}

export function moveSocial(d: Portfolio, activeId: string, overId: string) {
  move<Social>(d.contact.socials, activeId, overId);
}

/** A readable, unique-enough anchor id for a new section ("awards-k3x9"). */
export function sectionIdFor(title: string): string {
  return `${slugify(title)}-${Math.random().toString(36).slice(2, 6)}`;
}

/** Adds a custom section just before Contact (or at the end). */
export function addCustomSection(d: Portfolio, id: string, title: string, layout: CustomLayout) {
  const section: Section = { id, type: "custom", title: title.trim() || "New section", visible: true, layout, items: [] };
  const contactIndex = d.sections.findIndex((s) => s.type === "contact");
  if (contactIndex >= 0) d.sections.splice(contactIndex, 0, section);
  else d.sections.push(section);
}

export function removeSection(d: Portfolio, id: string) {
  const i = d.sections.findIndex((s) => s.id === id);
  if (i >= 0) d.sections.splice(i, 1);
}
