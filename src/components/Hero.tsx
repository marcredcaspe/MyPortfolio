import { motion } from "framer-motion";
import { LuArrowUpRight } from "react-icons/lu";
import type { Portfolio, SkillItem } from "../schema/portfolio";
import { effectOn } from "../schema/constants";
import { initials } from "../lib/sections";
import { EASE_OUT, fadeUp, stagger } from "../lib/motion";
import { useMediaUrl } from "../lib/media";
import { cn } from "../lib/cn";
import { useEditor } from "./editor-slot";
import { socialLabel } from "./SocialIcon";
import { RichText } from "./RichText";
import { ExternalLink } from "./ui";
import { Sphere3D } from "./Redshift3D";

/*
 * Redshift hero: a three-line name (plain, red, outline) with the intro and links on the
 * left; on the right, your photo in a red lens inside a turning wireframe sphere. A
 * perspective grid floor and a light-spectrum strip sit behind. Each effect can be switched
 * off in the editor (Look & 3D).
 */

export interface HeroProps {
  data: Portfolio;
  projectsHref: string | null;
  contactHref: string | null;
  skills: SkillItem[];
}

export function Hero({ data, projectsHref, contactHref }: HeroProps) {
  const { profile, contact, site } = data;
  const editor = useEditor();
  const avatar = useMediaUrl(profile.avatar);
  const resume = useMediaUrl(profile.resumeUrl);
  const socials = contact.socials.filter((s) => s.visible && s.url.trim());
  const fx = site.effects;

  return (
    <div className="relative isolate">
      {effectOn(fx, "floor") && (
        <div aria-hidden="true" className="persp-floor pointer-events-none absolute inset-x-[-30%] -bottom-24 -z-10 h-[26rem]">
          <div />
        </div>
      )}

      {editor && (
        <div className="mb-8">
          <editor.HeroToolbar />
        </div>
      )}

      <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] xl:grid-cols-[minmax(0,1fr)_minmax(0,31rem)]">
        <motion.div variants={stagger(0.08, 0.1)} initial="hidden" animate="show" className="order-2 min-w-0 lg:order-1">
          {profile.status && (
            <motion.p variants={fadeUp} className="chip mb-6 w-fit border-success/40 text-fg">
              <span className="relative flex size-2">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-success opacity-60 motion-reduce:animate-none" />
                <span className="relative inline-flex size-2 rounded-full bg-success" />
              </span>
              {profile.status}
            </motion.p>
          )}

          <h1 id="hero-name" className="rise font-display text-[clamp(3rem,8.6vw,8.75rem)] leading-[0.9] font-black tracking-[-0.04em] uppercase">
            <NameLines name={profile.name} />
          </h1>

          {profile.headline && (
            <motion.p variants={fadeUp} className="mt-8 text-xl font-semibold text-accent-text sm:text-2xl">
              {profile.headline}
            </motion.p>
          )}

          {profile.intro && (
            <motion.p variants={fadeUp} className="mt-3 max-w-2xl text-[1.0625rem] leading-9 text-muted sm:text-lg">
              <RichText text={profile.intro} />
            </motion.p>
          )}

          {(projectsHref || contactHref || socials.length > 0 || resume) && (
            <motion.div variants={fadeUp} className="mt-8 flex flex-wrap items-center gap-3">
              {projectsHref && (
                <a href={projectsHref} className="btn btn-primary">
                  View projects
                  <LuArrowUpRight className="size-4" aria-hidden="true" />
                </a>
              )}
              {contactHref && (
                <a href={contactHref} className="btn btn-glass">
                  Get in touch
                </a>
              )}
              {(socials.length > 0 || resume) && (
                <ul aria-label="Links" className="flex flex-wrap items-center gap-x-1 sm:ml-4">
                  {socials.map((s) => (
                    <li key={s.id}>
                      <ExternalLink
                        href={s.url}
                        className="group inline-flex min-h-11 items-center gap-0.5 px-1.5 font-mono text-[0.6875rem] tracking-[0.1em] text-muted uppercase transition-colors hover:text-accent"
                      >
                        {socialLabel(s)}
                        <LuArrowUpRight className="size-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" />
                      </ExternalLink>
                    </li>
                  ))}
                  {resume && (
                    <li>
                      <ExternalLink
                        href={resume}
                        className="group inline-flex min-h-11 items-center gap-0.5 px-1.5 font-mono text-[0.6875rem] tracking-[0.1em] text-muted uppercase transition-colors hover:text-accent"
                      >
                        Résumé
                        <LuArrowUpRight className="size-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" />
                      </ExternalLink>
                    </li>
                  )}
                </ul>
              )}
            </motion.div>
          )}
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.9, ease: EASE_OUT }}
          className="order-1 mx-auto w-full max-w-[24rem] lg:order-2 lg:max-w-none"
        >
          <HeroArt name={profile.name} src={avatar} sphere={effectOn(fx, "sphere")} />
          {effectOn(fx, "spectrum") && <Spectrum />}
        </motion.div>
      </div>
    </div>
  );
}

/** First word plain, middle words red, last word in outline. One word stays plain. */
function NameLines({ name }: { name: string }) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length <= 1) return <span className="block">{name}</span>;
  const first = words[0];
  const last = words[words.length - 1];
  const middle = words.slice(1, -1).join(" ");
  return (
    <>
      <span className="block">{first}</span>
      {middle && <span className="block text-accent">{middle}</span>}
      <span className="block text-outline">{last}</span>
    </>
  );
}

/** Photo in a red lens, inside the turning sphere (or just the lens if the sphere is off). */
function HeroArt({ name, src, sphere }: { name: string; src: string; sphere: boolean }) {
  return (
    <div className="relative aspect-square w-full">
      {sphere && <Sphere3D className="absolute inset-0 size-full" />}
      <div
        className={cn(
          "lens absolute top-1/2 left-1/2 aspect-square -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-full border-2 border-fg",
          sphere ? "w-[37%]" : "w-[62%]",
        )}
      >
        {src ? (
          <img src={src} alt={`Portrait of ${name}`} className="size-full object-cover object-top" />
        ) : (
          <span aria-hidden="true" className="flex size-full items-center justify-center font-display text-5xl font-black text-white/90">
            {initials(name)}
          </span>
        )}
      </div>
    </div>
  );
}

/** Thin light spectrum ending at red: the Redshift motif. */
function Spectrum() {
  return (
    <div aria-hidden="true" className="mx-auto mt-2 w-full max-w-[22rem]">
      <div className="spectrum relative h-1.5 overflow-hidden">
        <div className="spectrum-sweep absolute inset-y-0 left-0 w-1/4 bg-gradient-to-r from-transparent via-white/70 to-transparent" />
      </div>
      <div className="mt-2.5 flex justify-between font-mono text-[0.5625rem] tracking-[0.12em] text-muted uppercase">
        <span>380 nm</span>
        <span className="text-fg">λ 700 nm · red</span>
      </div>
    </div>
  );
}
