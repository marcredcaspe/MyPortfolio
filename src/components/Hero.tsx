import { motion } from "framer-motion";
import { LuArrowUpRight } from "react-icons/lu";
import type { Portfolio, SkillItem } from "../schema/portfolio";
import { initials } from "../lib/sections";
import { EASE_OUT, fadeUp, stagger } from "../lib/motion";
import { useMediaUrl } from "../lib/media";
import { techIconOr } from "../lib/techIcons";
import { useEditor } from "./editor-slot";
import { socialLabel } from "./SocialIcon";
import { RichText } from "./RichText";
import { ExternalLink } from "./ui";

/*
 * Editorial hero (inspired by Bryl Lim): photo beside the name and an intro sentence with
 * inline chips, a row of quick links, and a moving tech strip.
 */

export interface HeroProps {
  data: Portfolio;
  projectsHref: string | null;
  contactHref: string | null;
  skills: SkillItem[];
}

export function Hero({ data, projectsHref, contactHref, skills }: HeroProps) {
  const { profile, contact } = data;
  const editor = useEditor();
  const avatar = useMediaUrl(profile.avatar);
  const resume = useMediaUrl(profile.resumeUrl);
  const socials = contact.socials.filter((s) => s.visible && s.url.trim());

  return (
    <div className="relative">
      {editor && (
        <div className="mb-8">
          <editor.HeroToolbar />
        </div>
      )}

      <motion.div
        variants={stagger(0.08, 0.1)}
        initial="hidden"
        animate="show"
        className="grid items-center gap-8 sm:grid-cols-[13rem_1fr] md:grid-cols-[15rem_1fr] md:gap-10"
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.8, ease: EASE_OUT }}
          className="mx-auto w-full max-w-[15rem] sm:mx-0"
        >
          <Portrait name={profile.name} src={avatar} />
        </motion.div>

        <div className="min-w-0">
          {profile.status && (
            <motion.p variants={fadeUp} className="chip mb-4 w-fit border-success/30 text-fg">
              <span className="relative flex size-2">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-success opacity-60 motion-reduce:animate-none" />
                <span className="relative inline-flex size-2 rounded-full bg-success" />
              </span>
              {profile.status}
            </motion.p>
          )}

          <motion.h1 variants={fadeUp} id="hero-name" className="text-4xl font-bold sm:text-5xl">
            {profile.name}
          </motion.h1>

          {profile.headline && (
            <motion.p variants={fadeUp} className="mt-2 font-display text-lg font-semibold sm:text-xl">
              <span className="text-gradient">{profile.headline}</span>
            </motion.p>
          )}

          {profile.intro && (
            <motion.p variants={fadeUp} className="mt-5 max-w-xl text-base leading-8 text-muted sm:text-[1.0625rem]">
              <RichText text={profile.intro} />
            </motion.p>
          )}

          <motion.ul variants={fadeUp} aria-label="Links" className="mt-5 flex flex-wrap gap-x-4 gap-y-2 font-mono text-[0.8125rem]">
            {socials.map((s) => (
              <li key={s.id}>
                <ExternalLink href={s.url} className="group inline-flex items-center gap-0.5 text-muted transition-colors hover:text-fg">
                  {socialLabel(s).toLowerCase()}
                  <LuArrowUpRight className="size-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" />
                </ExternalLink>
              </li>
            ))}
            {resume && (
              <li>
                <ExternalLink href={resume} className="group inline-flex items-center gap-0.5 text-muted transition-colors hover:text-fg">
                  résumé
                  <LuArrowUpRight className="size-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" />
                </ExternalLink>
              </li>
            )}
          </motion.ul>

          {(projectsHref || contactHref) && (
            <motion.div variants={fadeUp} className="mt-6 flex flex-wrap gap-2.5">
              {projectsHref && (
                <a href={projectsHref} className="btn btn-primary btn-sm">
                  View projects
                  <LuArrowUpRight className="size-4" aria-hidden="true" />
                </a>
              )}
              {contactHref && (
                <a href={contactHref} className="btn btn-glass btn-sm">
                  Get in touch
                </a>
              )}
            </motion.div>
          )}
        </div>
      </motion.div>

      {skills.length >= 4 && <TechStrip skills={skills} />}
    </div>
  );
}

/** Cut-out photo on a red gradient card with a dot texture (or initials if there's no photo). */
function Portrait({ name, src }: { name: string; src: string }) {
  return (
    <div className="group relative">
      <div aria-hidden="true" className="dots absolute -right-4 -bottom-4 h-24 w-28 opacity-60" />
      <div aria-hidden="true" className="dots absolute -top-4 -left-4 h-20 w-20 opacity-40" />
      <div
        className="relative aspect-square overflow-hidden rounded-[1.75rem] border border-line"
        style={{
          background:
            "radial-gradient(120% 90% at 50% 100%, #e11d48 0%, #9f1239 38%, #4c0519 70%, #1a0a0f 100%)",
        }}
      >
        <div aria-hidden="true" className="dots absolute inset-0 opacity-25" />
        {src ? (
          <img
            src={src}
            alt={`Portrait of ${name}`}
            className="relative size-full object-cover object-top transition-transform duration-700 ease-out group-hover:scale-[1.04] motion-reduce:transition-none"
          />
        ) : (
          <span aria-hidden="true" className="relative flex size-full items-center justify-center font-display text-7xl font-bold text-white/90">
            {initials(name)}
          </span>
        )}
      </div>
    </div>
  );
}

/** Endless strip of your skills with their logos. Pauses on hover; static with reduced motion. */
function TechStrip({ skills }: { skills: SkillItem[] }) {
  const list = skills.map((s) => s.name.trim()).filter(Boolean);
  const loop = [...list, ...list];
  return (
    <div className="marquee marquee-mask mt-10 overflow-hidden" aria-label="Technologies I use">
      <ul className="marquee-track flex w-max gap-2.5">
        {loop.map((name, i) => {
          const Icon = techIconOr(name);
          return (
            <li
              key={`${name}-${i}`}
              aria-hidden={i >= list.length ? "true" : undefined}
              className="flex items-center gap-2 rounded-xl border border-line bg-subtle px-3.5 py-2 text-sm whitespace-nowrap"
            >
              <Icon className="size-4 text-accent-text" aria-hidden="true" />
              {name}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
