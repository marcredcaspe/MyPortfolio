import { useRef, type ReactNode } from "react";
import { motion, useReducedMotion, useScroll, useSpring } from "framer-motion";
import type { AnyItem } from "../schema/portfolio";
import { ItemList } from "./editor-slot";
import { GlassCard } from "./ui";

/*
 * Vertical timeline whose red progress line draws itself as you scroll.
 * Adapted from 21st.dev "Experience Timeline" (shadcn studio): same scroll-linked idea,
 * simplified to one GPU-friendly scaleY line, design-system tokens, and reduced-motion support.
 */
export function Timeline<T extends AnyItem>({
  sectionId,
  items,
  renderItem,
}: {
  sectionId: string;
  items: T[];
  renderItem: (item: T) => ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion() ?? false;
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 80%", "end 55%"] });
  const progress = useSpring(scrollYProgress, { stiffness: 120, damping: 24, mass: 0.4 });

  return (
    <div ref={ref} className="relative">
      <div aria-hidden="true" className="absolute top-3 bottom-3 left-[11px] w-px bg-line" />
      <motion.div
        aria-hidden="true"
        style={{ scaleY: reduce ? 1 : progress }}
        className="absolute top-3 bottom-3 left-[11px] w-px origin-top bg-linear-to-b from-accent-text via-accent to-accent/0"
      />
      <ItemList
        sectionId={sectionId}
        items={items}
        layout="list"
        as="ol"
        className="space-y-6"
        itemClassName="relative pl-10 sm:pl-12"
        renderItem={(item) => (
          <>
            <span
              aria-hidden="true"
              className="absolute top-7 left-[5px] size-[13px] rounded-full border-2 border-accent bg-bg shadow-[0_0_0_4px_var(--bg)]"
            />
            {renderItem(item)}
          </>
        )}
      />
    </div>
  );
}

/** Card used for every timeline entry. */
export function TimelineCard({
  title,
  subtitle,
  meta,
  children,
}: {
  title: string;
  subtitle?: string;
  meta?: string;
  children?: ReactNode;
}) {
  return (
    <GlassCard lift className="p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div className="min-w-0">
          <h3 className="text-lg font-semibold sm:text-xl">{title}</h3>
          {subtitle && <p className="mt-1 text-muted">{subtitle}</p>}
        </div>
        {meta && <span className="chip shrink-0">{meta}</span>}
      </div>
      {children}
    </GlassCard>
  );
}
