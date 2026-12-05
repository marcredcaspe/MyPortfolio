import type { IconType } from "react-icons";
import { FaLinkedin } from "react-icons/fa6";
import { LuGlobe, LuLink } from "react-icons/lu";
import { SiFacebook, SiGithub, SiInstagram, SiX, SiYoutube } from "react-icons/si";
import type { Social, SocialPlatform } from "../schema/portfolio";
import { PLATFORM_LABELS } from "../lib/sections";

export const PLATFORM_ICONS: Record<SocialPlatform, IconType> = {
  github: SiGithub,
  linkedin: FaLinkedin,
  facebook: SiFacebook,
  x: SiX,
  instagram: SiInstagram,
  youtube: SiYoutube,
  website: LuGlobe,
  other: LuLink,
};

export function socialLabel(social: Social): string {
  return social.label.trim() || PLATFORM_LABELS[social.platform];
}

export function SocialIcon({ platform, className }: { platform: SocialPlatform; className?: string }) {
  const Icon = PLATFORM_ICONS[platform];
  return <Icon className={className} aria-hidden="true" />;
}

/** "https://www.github.com/user/" → "github.com/user" */
export function prettyUrl(url: string): string {
  return url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");
}
