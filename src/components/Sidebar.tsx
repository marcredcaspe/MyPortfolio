import type { IconType } from "react-icons";
import { motion, useReducedMotion } from "framer-motion";
import {
  LuAward,
  LuBriefcase,
  LuFolderGit2,
  LuGraduationCap,
  LuLayers,
  LuMail,
  LuPresentation,
  LuSparkles,
  LuUser,
} from "react-icons/lu";
import type { Portfolio, SectionType } from "../schema/portfolio";
import { initials } from "../lib/sections";
import { useMediaUrl } from "../lib/media";
import { useActiveSection } from "../lib/hooks";
import { SPRING_SNAPPY } from "../lib/motion";
import { cn } from "../lib/cn";
import { ThemeToggle } from "./ThemeToggle";
import { SocialIcon, socialLabel } from "./SocialIcon";
import { ExternalLink } from "./ui";

/*
 * Desktop navigation rail, inspired by Bryl Lim's portfolio: name at the top, section
 * links with icons, and "reach me at" + socials pinned to the bottom. Phones use the
 * floating top navbar instead.
 */

export const SECTION_ICONS: Record<SectionType, IconType> = {
  about: LuUser,
  projects: LuFolderGit2,
  skills: LuLayers,
  experience: LuBriefcase,
  education: LuGraduationCap,
  certifications: LuAward,
  seminars: LuPresentation,
  custom: LuSparkles,
  contact: LuMail,
};

interface SidebarProps {
  data: Portfolio;
  items: Array<{ id: string; label: string; type: SectionType }>;
  belowEditorBar?: boolean;
}

export function Sidebar({ data, items, belowEditorBar = false }: SidebarProps) {
  const active = useActiveSection(items.map((i) => i.id));
  const reduce = useReducedMotion() ?? false;
  const avatar = useMediaUrl(data.profile.avatar);
  const socials = data.contact.socials.filter((s) => s.visible && s.url.trim());
  const { email } = data.contact;

  return (
    <aside
      aria-label="Site"
      className={cn(
        "fixed bottom-0 left-0 z-40 hidden w-72 flex-col border-r border-line bg-bg/70 backdrop-blur-xl lg:flex",
        belowEditorBar ? "top-14" : "top-0",
      )}
    >
      <a href="#top" className="group flex items-center gap-3 px-6 pt-7 pb-6">
        <span className="relative flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-accent font-display text-xs font-bold text-white ring-2 ring-line">
          {avatar ? <img src={avatar} alt="" className="size-full object-cover object-top" /> : initials(data.profile.name)}
        </span>
        <span className="min-w-0">
          <span className="block truncate font-display font-semibold transition-colors group-hover:text-accent-text">
            {data.profile.name}
          </span>
          {data.profile.headline && <span className="block truncate text-xs text-muted">{data.profile.headline}</span>}
        </span>
      </a>

      <nav aria-label="Sections" className="min-h-0 flex-1 overflow-y-auto px-3">
        <ul className="space-y-0.5">
          {items.map((item, i) => {
            const Icon = SECTION_ICONS[item.type];
            const isActive = active === item.id;
            return (
              <li key={item.id}>
                <a
                  href={`#${item.id}`}
                  aria-current={isActive ? "location" : undefined}
                  className={cn(
                    "relative isolate flex min-h-10 items-center gap-3 rounded-xl px-3 text-sm transition-colors",
                    isActive ? "text-fg" : "text-muted hover:text-fg",
                  )}
                >
                  {isActive && (
                    <motion.span
                      layoutId="sidebar-pill"
                      aria-hidden="true"
                      transition={reduce ? { duration: 0 } : SPRING_SNAPPY}
                      className="absolute inset-0 -z-10 rounded-xl bg-pill"
                    />
                  )}
                  <Icon className={cn("size-4 shrink-0", isActive && "text-accent-text")} aria-hidden="true" />
                  <span className="flex-1 truncate">{item.label}</span>
                  <span className="font-mono text-[0.6875rem] text-muted/70">{String(i + 1).padStart(2, "0")}</span>
                </a>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="space-y-4 border-t border-line px-6 py-5">
        <div className="flex items-center gap-1">
          <ThemeToggle />
          {socials.map((s) => (
            <ExternalLink
              key={s.id}
              href={s.url}
              label={socialLabel(s)}
              className="flex size-10 items-center justify-center rounded-full text-muted transition-colors hover:bg-pill hover:text-fg"
            >
              <SocialIcon platform={s.platform} className="size-4" />
            </ExternalLink>
          ))}
        </div>
        {email && (
          <div>
            <p className="text-xs leading-relaxed text-muted">For work, collabs & everything else, reach me at</p>
            <a
              href={`mailto:${email}`}
              className="mt-1.5 flex items-center gap-2 font-mono text-[0.8125rem] break-all text-fg transition-colors hover:text-accent-text"
            >
              <LuMail className="size-3.5 shrink-0" aria-hidden="true" />
              {email}
            </a>
          </div>
        )}
      </div>
    </aside>
  );
}
