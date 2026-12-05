import type { Variants } from "framer-motion";

/** Expo-out: fast start, gentle settle. Used for every entrance (see design-system/MASTER.md §5). */
export const EASE_OUT: [number, number, number, number] = [0.16, 1, 0.3, 1];

/**
 * Rise + un-blur. The blur is cleared to "none" at the end on purpose: a leftover
 * `filter: blur(0px)` would stop the frosted-glass cards inside from blurring the page.
 */
export function blurUp(delay = 0): Variants {
  return {
    hidden: { opacity: 0, y: 26, filter: "blur(8px)" },
    show: {
      opacity: 1,
      y: 0,
      filter: "blur(0px)",
      transition: { duration: 0.75, ease: EASE_OUT, delay },
      transitionEnd: { filter: "none" },
    },
  };
}

export const fadeUp: Variants = blurUp();

export const fadeIn: Variants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { duration: 0.5, ease: EASE_OUT } },
};

export function stagger(gap = 0.075, delay = 0): Variants {
  return {
    hidden: {},
    show: { transition: { staggerChildren: gap, delayChildren: delay } },
  };
}

/** Reveal once, when 15% of the element is on screen. */
export const VIEWPORT = { once: true, amount: 0.15 } as const;

export const SPRING_SNAPPY = { type: "spring", stiffness: 420, damping: 34, mass: 0.8 } as const;
