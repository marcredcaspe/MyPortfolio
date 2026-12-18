import { useCallback, useEffect, useId, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { cn } from "../lib/cn";
import { SPRING_SNAPPY } from "../lib/motion";
import { ThemeToggle } from "./ThemeToggle";
import { useActiveSection } from "../lib/hooks";

/*
 * Menu for phones, tablets and laptops below 1400px: just two small square buttons in the
 * top-right corner, the light/dark switch and the menu. The menu drops down from the
 * corner with the section links and "Get in touch". (Wider screens use FloatingNav.)
 * Link list adapted from 21st.dev "Floating Glassmorphic Navbar with Morphing Pill
 * Indicator" (themeocean).
 */

export interface NavItem {
  label: string;
  href: string;
}

interface NavbarProps {
  /** Kept for callers; the corner menu shows no name or photo. */
  name: string;
  avatar?: string;
  items: NavItem[];
  cta: NavItem | null;
  /** Push the bar down to make room for the editor toolbar. */
  belowEditorBar?: boolean;
}

interface NavLinksProps {
  items: NavItem[];
  active: string;
  hovered: string | null;
  layoutId: string;
  vertical?: boolean;
  reduceMotion: boolean;
  onHover: (href: string | null) => void;
  onSelect: () => void;
}

function NavLinks({ items, active, hovered, layoutId, vertical = false, reduceMotion, onHover, onSelect }: NavLinksProps) {
  const highlighted = hovered ?? active;
  return (
    <ul className={cn("flex", vertical ? "flex-col gap-1" : "items-center gap-0.5")}>
      {items.map((item) => {
        const isActive = item.href === active;
        const isHighlighted = item.href === highlighted;
        return (
          <li key={item.href}>
            <a
              href={item.href}
              aria-current={isActive ? "location" : undefined}
              onClick={() => onSelect()}
              onPointerEnter={(e) => {
                if (e.pointerType === "mouse") onHover(item.href);
              }}
              onPointerLeave={() => onHover(null)}
              onFocus={() => onHover(item.href)}
              onBlur={() => onHover(null)}
              className={cn(
                "relative isolate flex items-center px-3.5 py-2 font-mono text-[0.6875rem] tracking-[0.08em] whitespace-nowrap uppercase transition-colors duration-200",
                vertical && "min-h-11 px-4 py-3",
                isHighlighted ? "text-fg" : "text-muted",
              )}
            >
              {isHighlighted && (
                <motion.span
                  layoutId={layoutId}
                  aria-hidden="true"
                  transition={reduceMotion ? { duration: 0 } : SPRING_SNAPPY}
                  className="absolute inset-0 -z-10 bg-pill"
                />
              )}
              {item.label}
              {isActive && <span aria-hidden="true" className="ml-2 size-1.5 rounded-full bg-accent" />}
            </a>
          </li>
        );
      })}
    </ul>
  );
}

export function Navbar({ items, cta, belowEditorBar = false }: NavbarProps) {
  const [hovered, setHovered] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const mobileId = useId();
  const panelId = useId();
  const reduceMotion = useReducedMotion() ?? false;

  const activeId = useActiveSection(items.map((i) => i.href.slice(1)));
  const active = activeId ? `#${activeId}` : "";

  const handleSelect = useCallback(() => {
    setOpen(false);
  }, []);

  // A little more opacity and shadow once the page has scrolled.
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Mobile menu: close on Escape, outside click, or when the screen gets wide.
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        toggleRef.current?.focus();
      }
    };
    const onPointerDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    const wide = window.matchMedia("(min-width: 1400px)");
    const onResize = (e: MediaQueryListEvent) => {
      if (e.matches) setOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    wide.addEventListener("change", onResize);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
      wide.removeEventListener("change", onResize);
    };
  }, [open]);

  const tile = cn(
    "glass-strong flex size-11 shrink-0 items-center justify-center border border-line text-fg transition-[border-color,box-shadow] duration-300 hover:border-accent",
    scrolled && "shadow-xl shadow-black/25",
  );

  return (
    <header
      className={cn(
        "pointer-events-none fixed right-3 z-50 sm:right-5 min-[1400px]:hidden",
        belowEditorBar ? "top-[4.5rem]" : "top-3 sm:top-5",
      )}
    >
      <motion.div
        ref={rootRef}
        initial={reduceMotion ? false : { y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={reduceMotion ? { duration: 0 } : { type: "spring", stiffness: 260, damping: 26, delay: 0.1 }}
        className="pointer-events-auto relative"
      >
        <nav aria-label="Main" className="flex items-center gap-2">
          <ThemeToggle square={tile} />
          <button
            ref={toggleRef}
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            aria-controls={panelId}
            aria-label={open ? "Close menu" : "Open menu"}
            className={cn(tile, open && "border-accent")}
          >
            <span aria-hidden="true" className="relative block h-3.5 w-5">
              <span
                className={cn(
                  "absolute left-0 block h-0.5 w-5 bg-current transition-all duration-300 motion-reduce:transition-none",
                  open ? "top-1.5 rotate-45" : "top-0",
                )}
              />
              <span
                className={cn(
                  "absolute top-1.5 left-0 block h-0.5 w-5 bg-current transition-all duration-200 motion-reduce:transition-none",
                  open ? "scale-x-0 opacity-0" : "opacity-100",
                )}
              />
              <span
                className={cn(
                  "absolute left-0 block h-0.5 w-5 bg-current transition-all duration-300 motion-reduce:transition-none",
                  open ? "top-1.5 -rotate-45" : "top-3",
                )}
              />
            </span>
          </button>
        </nav>

        <AnimatePresence>
          {open && (
            <motion.div
              id={panelId}
              initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -10, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.97 }}
              transition={reduceMotion ? { duration: 0.1 } : SPRING_SNAPPY}
              style={{ transformOrigin: "top right" }}
              className="glass-strong absolute top-full right-0 mt-2 max-h-[calc(100dvh-7rem)] w-[min(20rem,calc(100vw-1.5rem))] overflow-y-auto border border-line p-2"
            >
              <NavLinks
                items={items}
                active={active}
                hovered={hovered}
                layoutId={`nav-pill-${mobileId}`}
                vertical
                reduceMotion={reduceMotion}
                onHover={setHovered}
                onSelect={handleSelect}
              />
              {cta && (
                <div className="mt-2 border-t border-line p-1 pt-3">
                  <a href={cta.href} onClick={() => handleSelect()} className="btn btn-primary w-full">
                    {cta.label}
                  </a>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </header>
  );
}
