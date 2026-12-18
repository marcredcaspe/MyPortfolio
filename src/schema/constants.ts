import type { ItemSection, Section } from "./portfolio";

/*
 * Runtime values shared by the schema, the site and the editor.
 * Kept free of zod so the public site bundle doesn't ship the validator.
 */

export const PROFICIENCY = ["Beginner", "Intermediate", "Advanced", "Expert"] as const;
export const CUSTOM_LAYOUTS = ["cards", "timeline", "list", "gallery"] as const;
export const SOCIAL_PLATFORMS = ["github", "linkedin", "facebook", "x", "instagram", "youtube", "website", "other"] as const;
export const VIDEO_KINDS = ["youtube", "vimeo", "drive", "file"] as const;

/** Visual effects you can switch off in the editor (Look & 3D). Missing = on. */
export const EFFECTS = [
  { key: "sphere", label: "3D sphere around your photo", help: "A slowly turning wireframe sphere with an orbit, behind your portrait in the hero." },
  { key: "floor", label: "Perspective grid floor", help: "The red grid that recedes to the horizon under the hero." },
  { key: "spectrum", label: "Spectrum strip", help: "The thin light-spectrum bar ending at red, beside the hero." },
  { key: "orbit", label: "Skills orbit map", help: "Your skills as moving points on rings, one ring per category. The list beside it always shows." },
] as const;
export type EffectKey = (typeof EFFECTS)[number]["key"];

/** Whether an effect is on (it's on unless you switched it off). */
export function effectOn(effects: Partial<Record<EffectKey, boolean>> | undefined, key: EffectKey): boolean {
  return effects?.[key] ?? true;
}

export function hasItems(section: Section): section is ItemSection {
  return section.type !== "about" && section.type !== "contact";
}
