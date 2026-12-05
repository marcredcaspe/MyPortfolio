import type { ReactNode } from "react";
import { motion } from "framer-motion";
import type { Section } from "../schema/portfolio";
import { SECTION_META } from "../lib/sections";
import { SECTION_ICONS } from "../lib/sectionIcons";
import { EASE_OUT, VIEWPORT } from "../lib/motion";
import { cn } from "../lib/cn";
import { useEditor } from "./editor-slot";

/**
 * Section wrapper: the section's icon in a glowing red tile (springs in and sends out one
 * ring pulse), the title un-blurring beside it, a hairline that draws in, an optional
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
      className={cn("relative py-12 sm:py-14", editor && !section.visible && "opacity-55")}
    >
      <motion.header initial="hidden" whileInView="show" viewport={VIEWPORT} className="mb-7 flex items-center gap-4">
        <h2 id={titleId} className="flex shrink-0 items-center gap-3 font-mono text-sm font-normal tracking-normal text-fg">
          <span aria-hidden="true" className="relative grid size-9 place-items-center">
            {/* One ring pulse when the heading arrives. */}
            <motion.span
              className="absolute inset-0 rounded-xl border border-accent"
              variants={{
                hidden: { scale: 1, opacity: 0 },
                show: { scale: [1, 1.9], opacity: [0.7, 0], transition: { duration: 1.1, ease: "easeOut", delay: 0.35 } },
              }}
            />
            <motion.span
              className="section-icon relative grid size-9 place-items-center rounded-xl bg-gradient-accent text-white"
              variants={{
                hidden: { scale: 0.3, rotate: -35, opacity: 0 },
                show: { scale: 1, rotate: 0, opacity: 1, transition: { type: "spring", stiffness: 320, damping: 16, mass: 0.8 } },
              }}
            >
              <Icon className="size-[1.05rem]" />
            </motion.span>
          </span>
          <motion.span
            variants={{
              hidden: { opacity: 0, x: -10, filter: "blur(6px)" },
              show: {
                opacity: 1,
                x: 0,
                filter: "blur(0px)",
                transition: { duration: 0.7, ease: EASE_OUT, delay: 0.12 },
                transitionEnd: { filter: "none" },
              },
            }}
          >
            {title.toLowerCase()}
          </motion.span>
        </h2>
        <motion.span
          aria-hidden="true"
          variants={{ hidden: { scaleX: 0 }, show: { scaleX: 1, transition: { duration: 1.1, ease: EASE_OUT, delay: 0.25 } } }}
          className="h-px flex-1 origin-left bg-linear-to-r from-accent/60 via-line to-transparent"
        />
        {note && (
          <motion.span
            variants={{ hidden: { opacity: 0 }, show: { opacity: 1, transition: { duration: 0.6, delay: 0.5 } } }}
            className="shrink-0 font-mono text-[0.6875rem] tracking-wider text-muted uppercase"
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
