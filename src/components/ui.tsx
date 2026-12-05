import type { ReactNode } from "react";
import { motion } from "framer-motion";
import { LuX } from "react-icons/lu";
import { cn } from "../lib/cn";
import { blurUp, fadeUp, VIEWPORT } from "../lib/motion";

/** Frosted surface used by every card. `lift` adds the hover lift for interactive cards. */
export function GlassCard({ className, children, lift = false }: { className?: string; children: ReactNode; lift?: boolean }) {
  return <div className={cn("glass rounded-3xl", lift && "lift", className)}>{children}</div>;
}

/** Fade-and-rise when scrolled into view (opacity-only under reduced motion). */
export function Reveal({ children, className, delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const variants = delay ? blurUp(delay) : fadeUp;
  return (
    <motion.div className={className} variants={variants} initial="hidden" whileInView="show" viewport={VIEWPORT}>
      {children}
    </motion.div>
  );
}

export function CloseButton({ onClick, label = "Close" }: { onClick: () => void; label?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="flex size-10 shrink-0 items-center justify-center rounded-full text-fg transition-colors hover:bg-pill pointer-coarse:size-11"
    >
      <LuX className="size-5" aria-hidden="true" />
    </button>
  );
}

/** Opens in a new tab with safe rel attributes. */
export function ExternalLink({ href, className, children, label }: { href: string; className?: string; children: ReactNode; label?: string }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={className} aria-label={label}>
      {children}
    </a>
  );
}

/** Small placeholder text shown only inside the editor. */
export function EditorHint({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-2xl border border-dashed border-line px-4 py-6 text-center text-sm text-muted">{children}</p>
  );
}
