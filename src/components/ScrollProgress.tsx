import { motion, useScroll, useSpring } from "framer-motion";

/** Thin red reading-progress line along the top edge of the window. */
export function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 140, damping: 30, mass: 0.4 });
  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX }}
      className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-[3px] origin-left bg-gradient-accent shadow-[0_0_12px_var(--accent)]"
    />
  );
}
