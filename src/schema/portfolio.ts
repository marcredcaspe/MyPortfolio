import { z } from "zod";
import { CUSTOM_LAYOUTS, PROFICIENCY, SOCIAL_PLATFORMS, VIDEO_KINDS } from "./constants";

/*
 * The single source of truth for content/portfolio.json.
 * Both the public site and the editor app read data shaped by this schema.
 * The build fails if content/portfolio.json doesn't match it.
 *
 * Conventions:
 * - Every list item has a stable `id` (used for drag-and-drop and readable change lists).
 * - Text fields are always present; an empty string means "not set".
 * - Dates are free text, but "YYYY", "YYYY-MM" or "YYYY-MM-DD" display nicely.
 * - Media paths without "http" are files in public/ (e.g. "media/demo.mp4").
 */

const id = z.string().min(1, "id is required");
const text = z.string();

const itemBase = { id, visible: z.boolean() };

export const SkillItemSchema = z.object({
  ...itemBase,
  name: text,
  category: text,
  proficiency: z.enum(PROFICIENCY),
});

export const EducationItemSchema = z.object({
  ...itemBase,
  school: text,
  degree: text,
  start: text,
  end: text,
  details: text,
});

export const SeminarItemSchema = z.object({
  ...itemBase,
  title: text,
  organizer: text,
  date: text,
  location: text,
  certificateUrl: text,
});

export const CertificationItemSchema = z.object({
  ...itemBase,
  name: text,
  issuer: text,
  date: text,
  credentialId: text,
  url: text,
});

export const ExperienceItemSchema = z.object({
  ...itemBase,
  role: text,
  org: text,
  start: text,
  end: text,
  highlights: z.array(text),
});

export const VideoSchema = z.object({
  kind: z.enum(VIDEO_KINDS),
  src: z.string().min(1),
});

export const ProjectItemSchema = z.object({
  ...itemBase,
  title: text,
  description: text,
  role: text,
  tech: z.array(text),
  video: VideoSchema.nullable(),
  poster: text,
  repoUrl: text,
  demoUrl: text,
  date: text,
  featured: z.boolean(),
});

export const CustomItemSchema = z.object({
  ...itemBase,
  title: text,
  subtitle: text,
  date: text,
  description: text,
  image: text,
  url: text,
});

const sectionBase = { id, title: text, visible: z.boolean() };

export const SectionSchema = z.discriminatedUnion("type", [
  z.object({ ...sectionBase, type: z.literal("about") }),
  z.object({ ...sectionBase, type: z.literal("contact") }),
  z.object({ ...sectionBase, type: z.literal("skills"), items: z.array(SkillItemSchema) }),
  z.object({ ...sectionBase, type: z.literal("education"), items: z.array(EducationItemSchema) }),
  z.object({ ...sectionBase, type: z.literal("seminars"), items: z.array(SeminarItemSchema) }),
  z.object({ ...sectionBase, type: z.literal("certifications"), items: z.array(CertificationItemSchema) }),
  z.object({ ...sectionBase, type: z.literal("experience"), items: z.array(ExperienceItemSchema) }),
  z.object({ ...sectionBase, type: z.literal("projects"), items: z.array(ProjectItemSchema) }),
  z.object({ ...sectionBase, type: z.literal("custom"), layout: z.enum(CUSTOM_LAYOUTS), items: z.array(CustomItemSchema) }),
]);

export const SocialSchema = z.object({
  id,
  platform: z.enum(SOCIAL_PLATFORMS),
  label: text,
  url: text,
  visible: z.boolean(),
});

export const PortfolioSchema = z
  .object({
    schemaVersion: z.literal(1),
    site: z.object({
      title: text,
      description: text,
      ogImage: text,
      /** Look & 3D switches. Optional so older content stays valid; a missing switch means on. */
      effects: z
        .object({
          sphere: z.boolean().optional(),
          floor: z.boolean().optional(),
          spectrum: z.boolean().optional(),
          orbit: z.boolean().optional(),
        })
        .optional(),
    }),
    profile: z.object({
      name: z.string().min(1, "Your name can't be empty"),
      headline: text,
      intro: text,
      status: text,
      location: text,
      avatar: text,
      about: text,
      resumeUrl: text,
    }),
    contact: z.object({
      message: text,
      email: text,
      phone: text,
      socials: z.array(SocialSchema),
    }),
    sections: z.array(SectionSchema),
  })
  .superRefine((data, ctx) => {
    const sectionIds = new Set<string>();
    data.sections.forEach((section, si) => {
      if (sectionIds.has(section.id)) {
        ctx.addIssue({ code: "custom", path: ["sections", si, "id"], message: `Duplicate section id "${section.id}"` });
      }
      sectionIds.add(section.id);
      if ("items" in section) {
        const itemIds = new Set<string>();
        section.items.forEach((item, ii) => {
          if (itemIds.has(item.id)) {
            ctx.addIssue({ code: "custom", path: ["sections", si, "items", ii, "id"], message: `Duplicate item id "${item.id}" in section "${section.title}"` });
          }
          itemIds.add(item.id);
        });
      }
    });
    const socialIds = new Set<string>();
    data.contact.socials.forEach((social, i) => {
      if (socialIds.has(social.id)) {
        ctx.addIssue({ code: "custom", path: ["contact", "socials", i, "id"], message: `Duplicate social id "${social.id}"` });
      }
      socialIds.add(social.id);
    });
  });

export type Portfolio = z.infer<typeof PortfolioSchema>;
export type Section = z.infer<typeof SectionSchema>;
export type SectionType = Section["type"];
export type SectionOf<T extends SectionType> = Extract<Section, { type: T }>;
export type ItemSection = Exclude<Section, { type: "about" | "contact" }>;
export type ItemSectionType = ItemSection["type"];
export type ItemOf<T extends ItemSectionType> = SectionOf<T>["items"][number];
export type AnyItem = ItemSection["items"][number];

export type SkillItem = z.infer<typeof SkillItemSchema>;
export type EducationItem = z.infer<typeof EducationItemSchema>;
export type SeminarItem = z.infer<typeof SeminarItemSchema>;
export type CertificationItem = z.infer<typeof CertificationItemSchema>;
export type ExperienceItem = z.infer<typeof ExperienceItemSchema>;
export type ProjectItem = z.infer<typeof ProjectItemSchema>;
export type CustomItem = z.infer<typeof CustomItemSchema>;
export type Video = z.infer<typeof VideoSchema>;
export type Social = z.infer<typeof SocialSchema>;
export type Proficiency = (typeof PROFICIENCY)[number];
export type CustomLayout = (typeof CUSTOM_LAYOUTS)[number];
export type SocialPlatform = (typeof SOCIAL_PLATFORMS)[number];

/** Human-readable list of problems, one per line, for error messages. */
export function formatIssues(error: z.ZodError): string {
  return error.issues
    .map((issue) => `• ${issue.path.length ? issue.path.map(String).join(".") : "(root)"}: ${issue.message}`)
    .join("\n");
}
