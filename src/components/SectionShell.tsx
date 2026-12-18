import type { ReactNode } from "react";
import { motion } from "framer-motion";
import type { Section } from "../schema/portfolio";
import { SECTION_META } from "../lib/sections";
import { SECTION_ICONS } from "../lib/sectionIcons";
import { EASE_OUT, VIEWPORT } from "../lib/motion";
import { cn } from "../lib/cn";
import { useEditor } from "./editor-slot";

/**
 * Section wrapper (Redshift): the section's icon in a red-outlined diamond that spins in,
 * a large display title that rises beside it, a hairline that draws in, an optional mono
 * note on the right, and the editor toolbar slot.
 */
export function SectionShell({
  section,
  note,
  children,
}: {
  section: Section;
  /** Position among the sections. No longer shown; kept so callers don't need changing. */
  index?: number;
  note?: string;
  children: ReactNode;
}) {
  const editor = useEditor();
  const title = section.title || SECTION_META[section.type].label;
  const titleId = `${section.id}-title`;
  const Icon = SECTION_ICONS[section.type];

  return (
    <section
      id={section.id}
      aria-labelledby={titleId}
      className={cn("relative py-16 sm:py-20", editor && !section.visible && "opacity-55")}
    >
      <motion.header initial="hidden" whileInView="show" viewport={VIEWPORT} className="mb-10 flex flex-wrap items-end gap-x-6 gap-y-3">
        <h2 id={titleId} className="flex min-w-0 items-center gap-5 font-display text-[clamp(2rem,4.6vw,3.5rem)] leading-none font-extrabold tracking-[-0.03em] text-fg">
          <motion.span
            aria-hidden="true"
            className="grid size-12 shrink-0 place-items-center sm:size-13"
            variants={{
              hidden: { scale: 0.3, rotate: -90, opacity: 0 },
              show: { scale: 1, rotate: 0, opacity: 1, transition: { type: "spring", stiffness: 260, damping: 18, mass: 0.8 } },
            }}
          >
            <span className="section-icon grid size-[2.35rem] place-items-center sm:size-[2.6rem]">
              <Icon className="size-[1.15rem]" />
            </span>
          </motion.span>
          <motion.span
            className="min-w-0 break-words"
            variants={{
              hidden: { opacity: 0, y: 18 },
              show: { opacity: 1, y: 0, transition: { duration: 0.8, ease: EASE_OUT, delay: 0.1 } },
            }}
          >
            {title}
          </motion.span>
        </h2>
        <motion.span
          aria-hidden="true"
          variants={{ hidden: { scaleX: 0 }, show: { scaleX: 1, transition: { duration: 1.1, ease: EASE_OUT, delay: 0.25 } } }}
          className="mb-3 hidden h-px min-w-12 flex-1 origin-left bg-linear-to-r from-accent/70 via-line to-transparent sm:block"
        />
        {note && (
          <motion.span
            variants={{ hidden: { opacity: 0 }, show: { opacity: 1, transition: { duration: 0.6, delay: 0.5 } } }}
            className="mb-2 shrink-0 font-mono text-[0.6875rem] tracking-[0.14em] text-muted uppercase"
          >
            {note}
          </motion.span>
        )}
      </motion.header>
      {editor && <editor.SectionToolbar section={section} />}
      {children}
    </section>
  );
}
