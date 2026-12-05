import type { AnyItem, CustomLayout, ItemSectionType, Portfolio, Section, SectionType, SocialPlatform } from "../schema/portfolio";
import { hasItems } from "../schema/constants";

/** Display info for each section type. `noun` is used in "Add project", "Removed seminar: …". */
export const SECTION_META: Record<SectionType, { label: string; noun: string; eyebrow: string }> = {
  about: { label: "About", noun: "about", eyebrow: "About" },
  contact: { label: "Contact", noun: "contact", eyebrow: "Contact" },
  skills: { label: "Skills", noun: "skill", eyebrow: "Skills" },
  education: { label: "Education", noun: "education entry", eyebrow: "Education" },
  seminars: { label: "Seminars & Trainings", noun: "seminar", eyebrow: "Learning" },
  certifications: { label: "Certifications", noun: "certification", eyebrow: "Credentials" },
  experience: { label: "Experience", noun: "experience", eyebrow: "Experience" },
  projects: { label: "Projects", noun: "project", eyebrow: "Selected work" },
  custom: { label: "Custom", noun: "item", eyebrow: "More" },
};

export const LAYOUT_LABELS: Record<CustomLayout, string> = {
  cards: "Cards",
  timeline: "Timeline",
  list: "List",
  gallery: "Gallery",
};

/** Field labels per item type, shared by the editor forms and the change list. */
export const FIELD_LABELS: Record<ItemSectionType, Record<string, string>> = {
  skills: { name: "Name", category: "Category", proficiency: "Proficiency" },
  education: { school: "School", degree: "Degree", start: "Start", end: "End", details: "Details" },
  seminars: { title: "Title", organizer: "Organizer", date: "Date", location: "Location", certificateUrl: "Certificate link" },
  certifications: { name: "Name", issuer: "Issuer", date: "Date", credentialId: "Credential ID", url: "Verification link" },
  experience: { role: "Role", org: "Organization", start: "Start", end: "End", highlights: "Highlights" },
  projects: {
    title: "Title",
    description: "Description",
    role: "Role",
    tech: "Tech stack",
    video: "Video",
    poster: "Poster image",
    repoUrl: "GitHub link",
    demoUrl: "Live demo link",
    date: "Date",
    featured: "Featured",
  },
  custom: { title: "Title", subtitle: "Subtitle", date: "Date", description: "Description", image: "Image", url: "Link" },
};

export const PROFILE_LABELS: Record<string, string> = {
  name: "Name",
  headline: "Headline",
  intro: "Intro",
  status: "Status",
  location: "Location",
  avatar: "Photo",
  about: "About text",
  resumeUrl: "Résumé link",
};

export const CONTACT_LABELS: Record<string, string> = {
  message: "Message",
  email: "Email",
  phone: "Phone",
};

export const PLATFORM_LABELS: Record<SocialPlatform, string> = {
  github: "GitHub",
  linkedin: "LinkedIn",
  facebook: "Facebook",
  x: "X",
  instagram: "Instagram",
  youtube: "YouTube",
  website: "Website",
  other: "Link",
};

export const SITE_LABELS: Record<string, string> = {
  title: "Page title",
  description: "Search description",
  ogImage: "Link preview image",
};

/** The text used to name an item in lists and change summaries. */
export function itemLabel(type: ItemSectionType, item: AnyItem): string {
  const r = item as Record<string, unknown>;
  const pick = (...keys: string[]) => {
    for (const k of keys) {
      const v = r[k];
      if (typeof v === "string" && v.trim()) return v.trim();
    }
    return "";
  };
  let label = "";
  switch (type) {
    case "skills":
    case "certifications":
      label = pick("name");
      break;
    case "education":
      label = pick("degree", "school");
      break;
    case "experience": {
      const role = pick("role");
      const org = pick("org");
      label = role && org ? `${role} at ${org}` : role || org;
      break;
    }
    case "seminars":
    case "projects":
    case "custom":
      label = pick("title");
      break;
  }
  return label || `Untitled ${SECTION_META[type].noun}`;
}

/** Is this section shown on the public site? Hidden, or empty item sections are skipped. */
export function isSectionShown(section: Section, _data?: Portfolio): boolean {
  if (!section.visible) return false;
  if (hasItems(section)) return section.items.some((item) => item.visible);
  return true;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "2025-06" → "Jun 2025", "2025-06-14" → "Jun 14, 2025", anything else is returned as typed. */
export function formatDate(value: string): string {
  const v = value.trim();
  const m = /^(\d{4})(?:-(\d{2}))?(?:-(\d{2}))?$/.exec(v);
  if (!m) return v;
  const [, y, mo, d] = m;
  if (!mo) return y;
  const month = MONTHS[Number(mo) - 1];
  if (!month) return v;
  if (!d) return `${month} ${y}`;
  return `${month} ${Number(d)}, ${y}`;
}

/** "Jun 2023 – Present" style ranges. An empty end means ongoing when a start exists. */
export function formatRange(start: string, end: string): string {
  const s = formatDate(start);
  const e = formatDate(end);
  if (!s && !e) return "";
  if (!s) return e;
  return `${s} – ${e || "Present"}`;
}

/** Initials for monograms: "Marc Red M. Caspe" → "MC". */
export function initials(name: string): string {
  const words = name.replace(/[^\p{L}\s]/gu, " ").split(/\s+/).filter(Boolean);
  if (words.length === 0) return "?";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[words.length - 1][0]).toUpperCase();
}

/** Split a multi-paragraph text field on blank lines. */
export function paragraphs(text: string): string[] {
  return text
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
}
