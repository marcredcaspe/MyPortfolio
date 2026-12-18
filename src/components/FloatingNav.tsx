import { useEffect, useRef } from "react";
import { motion, useReducedMotion } from "framer-motion";
import type { Portfolio, SectionType } from "../schema/portfolio";
import { SECTION_ICONS } from "../lib/sectionIcons";
import { useActiveSection } from "../lib/hooks";
import { cn } from "../lib/cn";
import { ThemeToggle } from "./ThemeToggle";
import { SocialIcon, socialLabel } from "./SocialIcon";
import { ExternalLink } from "./ui";

/*
 * Looping navigation for wide screens: a flat, straight list of section names down the left
 * edge. The current section is in the middle, big, lit and marked with a red line; the
 * others get smaller and fainter with distance. The list wraps around, so the last section
 * (Contact) sits above the first (About). Top right: theme switch and "Get in touch".
 */

const ROW = 54; // px between wheel slots
const VISIBLE = 3; // slots shown above and below the selected one

interface FloatingNavProps {
  data: Portfolio;
  items: Array<{ id: string; label: string; type: SectionType }>;
  cta?: { label: string; href: string } | null;
  belowEditorBar?: boolean;
}

/** Signed distance from `center` around a loop of `n` items (shortest way round). */
function loopDistance(i: number, center: number, n: number): number {
  let d = (((i - center) % n) + n) % n;
  if (d > n / 2) d -= n;
  return d;
}

function look(distance: number) {
  const a = Math.abs(distance);
  if (a === 0) return { scale: 1.18, opacity: 1 };
  if (a === 1) return { scale: 0.82, opacity: 0.6 };
  if (a === 2) return { scale: 0.82, opacity: 0.34 };
  if (a === 3) return { scale: 0.82, opacity: 0.14 };
  return { scale: 0.82, opacity: 0 };
}

export function FloatingNav({ data, items, cta = null, belowEditorBar = false }: FloatingNavProps) {
  const active = useActiveSection(items.map((i) => i.id));
  const reduce = useReducedMotion() ?? false;
  const n = items.length;
  const activeIndex = items.findIndex((i) => i.id === active);
  const center = Math.max(0, activeIndex);
  const socials = data.contact.socials.filter((s) => s.visible && s.url.trim());
  const spring = reduce ? { duration: 0 } : { type: "spring" as const, stiffness: 210, damping: 28, mass: 0.9 };

  // Remember where each item was, so an item wrapping from the bottom to the top
  // teleports (while invisible) instead of flying across the wheel.
  const previous = useRef<Record<string, number>>({});
  const distances = items.map((_, i) => loopDistance(i, center, n));
  useEffect(() => {
    const next: Record<string, number> = {};
    items.forEach((item, i) => (next[item.id] = distances[i]));
    previous.current = next;
  });

  if (n === 0) return null;

  return (
    <>
      <nav
        aria-label="Sections"
        className="pointer-events-none fixed top-1/2 left-8 z-40 hidden h-[72vh] w-[18rem] -translate-y-1/2 min-[1400px]:block"
        style={{
          maskImage: "linear-gradient(transparent, black 18%, black 82%, transparent)",
          WebkitMaskImage: "linear-gradient(transparent, black 18%, black 82%, transparent)",
        }}
      >
        <ul className="absolute top-1/2 left-0">
          {items.map((item, i) => {
            const Icon = SECTION_ICONS[item.type];
            const d = distances[i];
            const before = previous.current[item.id];
            const wrapped = before !== undefined && Math.abs(before - d) > 1.5;
            const selected = i === activeIndex;
            const { scale, opacity } = look(activeIndex < 0 && d === 0 ? 1 : d);
            const shown = Math.abs(d) <= VISIBLE;
            return (
              <motion.li
                key={item.id}
                className="absolute top-0 left-0 flex items-center"
                style={{ height: ROW, marginTop: -ROW / 2, transformOrigin: "left center" }}
                initial={false}
                animate={{ y: d * ROW, scale, opacity }}
                transition={wrapped ? { duration: 0 } : spring}
              >
                <a
                  href={`#${item.id}`}
                  aria-current={selected ? "location" : undefined}
                  tabIndex={shown ? undefined : -1}
                  className={cn(
                    "group flex items-center gap-2.5 py-1 pr-2 text-[1.25rem] leading-none font-semibold tracking-tight whitespace-nowrap transition-colors",
                    shown ? "pointer-events-auto" : "pointer-events-none",
                    selected ? "text-fg" : "text-muted hover:text-fg",
                  )}
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      "h-0.5 transition-all duration-500",
                      selected ? "w-7 bg-accent shadow-[0_0_12px_var(--accent)]" : "w-3 bg-line group-hover:w-5 group-hover:bg-muted",
                    )}
                  />
                  <Icon className={cn("size-[0.8em] shrink-0", selected && "text-accent")} aria-hidden="true" />
                  <span className={cn(selected && "drop-shadow-[0_0_18px_color-mix(in_oklab,var(--accent)_45%,transparent)]")}>{item.label}</span>
                </a>
              </motion.li>
            );
          })}
        </ul>
      </nav>

      <div
        className={cn(
          "fixed right-8 z-40 hidden items-center gap-3 min-[1400px]:flex",
          belowEditorBar ? "top-[4.75rem]" : "top-6",
        )}
      >
        <ThemeToggle className="border border-line text-fg hover:border-accent" />
        {cta && (
          <a href={cta.href} className="btn btn-primary btn-sm">
            {cta.label}
          </a>
        )}
      </div>

      <div className="fixed bottom-6 left-7 z-40 hidden items-center gap-1 min-[1400px]:flex">
        {socials.map((s) => (
          <ExternalLink
            key={s.id}
            href={s.url}
            label={socialLabel(s)}
            className="flex size-10 items-center justify-center text-muted transition-colors hover:bg-pill hover:text-accent"
          >
            <SocialIcon platform={s.platform} className="size-4" />
          </ExternalLink>
        ))}
      </div>
    </>
  );
}
