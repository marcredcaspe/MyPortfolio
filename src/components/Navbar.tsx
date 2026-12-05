import { useCallback, useEffect, useId, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { cn } from "../lib/cn";
import { initials } from "../lib/sections";
import { SPRING_SNAPPY } from "../lib/motion";
import { ThemeToggle } from "./ThemeToggle";
import { useActiveSection } from "../lib/hooks";

/*
 * Adapted from 21st.dev "Floating Glassmorphic Navbar with Morphing Pill Indicator"
 * (themeocean). Changes: design-system tokens, theme toggle, follows the sections that
 * actually exist, optional offset for the editor bar, brand monogram from the name.
 */

export interface NavItem {
  label: string;
  href: string;
}

interface NavbarProps {
  name: string;
  /** Photo URL for the brand mark; initials are shown without one. */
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
                "relative isolate flex items-center rounded-full px-3.5 py-2 text-sm font-medium whitespace-nowrap transition-colors duration-200",
                vertical && "min-h-11 px-4 py-3",
                isHighlighted ? "text-fg" : "text-muted",
              )}
            >
              {isHighlighted && (
                <motion.span
                  layoutId={layoutId}
                  aria-hidden="true"
                  transition={reduceMotion ? { duration: 0 } : SPRING_SNAPPY}
                  className="absolute inset-0 -z-10 rounded-full bg-pill"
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

export function Navbar({ name, avatar, items, cta, belowEditorBar = false }: NavbarProps) {
  const [hovered, setHovered] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const desktopId = useId();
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
    const wide = window.matchMedia("(min-width: 1280px)");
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

  return (
    <header
      className={cn(
        "pointer-events-none fixed inset-x-0 z-50 flex justify-center px-3 min-[1400px]:hidden",
        belowEditorBar ? "top-[4.5rem]" : "top-3 sm:top-4",
      )}
    >
      <motion.div
        ref={rootRef}
        initial={reduceMotion ? false : { y: -28, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={reduceMotion ? { duration: 0 } : { type: "spring", stiffness: 260, damping: 26, delay: 0.1 }}
        className="pointer-events-auto relative w-full max-w-md xl:w-auto xl:max-w-none"
      >
        <nav
          aria-label="Main"
          className={cn(
            "glass-strong relative flex items-center justify-between gap-2 rounded-full px-2 py-2 transition-shadow duration-300 xl:gap-3",
            scrolled && "shadow-2xl shadow-black/20",
          )}
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-8 top-0 h-px bg-linear-to-r from-transparent via-accent-text/40 to-transparent"
          />

          <a
            href="#top"
            onClick={() => handleSelect()}
            className="flex min-w-0 items-center gap-2.5 rounded-full py-1 pr-3 pl-1 text-sm font-semibold tracking-tight text-fg transition-opacity hover:opacity-80"
          >
            <span className="flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-accent font-display text-xs font-bold text-white">
              {avatar ? <img src={avatar} alt="" className="size-full object-cover object-top" /> : initials(name)}
            </span>
            <span className="truncate">{name}</span>
          </a>

          <div className="hidden xl:block">
            <NavLinks
              items={items}
              active={active}
              hovered={hovered}
              layoutId={`nav-pill-${desktopId}`}
              reduceMotion={reduceMotion}
              onHover={setHovered}
              onSelect={handleSelect}
            />
          </div>

          <div className="flex items-center gap-1">
            <ThemeToggle />
            {cta && (
              <a href={cta.href} onClick={() => handleSelect()} className="btn btn-primary btn-sm hidden xl:inline-flex">
                {cta.label}
              </a>
            )}
            <button
              ref={toggleRef}
              type="button"
              onClick={() => setOpen((o) => !o)}
              aria-expanded={open}
              aria-controls={panelId}
              aria-label={open ? "Close menu" : "Open menu"}
              className="relative flex size-10 shrink-0 items-center justify-center rounded-full text-fg transition-colors hover:bg-pill pointer-coarse:size-11 xl:hidden"
            >
              <span aria-hidden="true" className="relative block h-3.5 w-5">
                <span
                  className={cn(
                    "absolute left-0 block h-0.5 w-5 rounded-full bg-current transition-all duration-300 motion-reduce:transition-none",
                    open ? "top-1.5 rotate-45" : "top-0",
                  )}
                />
                <span
                  className={cn(
                    "absolute top-1.5 left-0 block h-0.5 w-5 rounded-full bg-current transition-all duration-200 motion-reduce:transition-none",
                    open ? "scale-x-0 opacity-0" : "opacity-100",
                  )}
                />
                <span
                  className={cn(
                    "absolute left-0 block h-0.5 w-5 rounded-full bg-current transition-all duration-300 motion-reduce:transition-none",
                    open ? "top-1.5 -rotate-45" : "top-3",
                  )}
                />
              </span>
            </button>
          </div>
        </nav>

        <AnimatePresence>
          {open && (
            <motion.div
              id={panelId}
              initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -10, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.97 }}
              transition={reduceMotion ? { duration: 0.1 } : SPRING_SNAPPY}
              style={{ transformOrigin: "top center" }}
              className="glass-strong absolute inset-x-0 top-full mt-2 max-h-[calc(100dvh-7rem)] overflow-y-auto rounded-3xl p-2 xl:hidden"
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
