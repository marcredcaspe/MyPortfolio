import type { IconType } from "react-icons";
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
import type { SectionType } from "../schema/portfolio";

/** One icon per section type, shared by the side menu and the section headings. */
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
