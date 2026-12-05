import type { ItemSection, Section } from "./portfolio";

/*
 * Runtime values shared by the schema, the site and the editor.
 * Kept free of zod so the public site bundle doesn't ship the validator.
 */

export const PROFICIENCY = ["Beginner", "Intermediate", "Advanced", "Expert"] as const;
export const CUSTOM_LAYOUTS = ["cards", "timeline", "list", "gallery"] as const;
export const SOCIAL_PLATFORMS = ["github", "linkedin", "facebook", "x", "instagram", "youtube", "website", "other"] as const;
export const VIDEO_KINDS = ["youtube", "vimeo", "drive", "file"] as const;

export function hasItems(section: Section): section is ItemSection {
  return section.type !== "about" && section.type !== "contact";
}
