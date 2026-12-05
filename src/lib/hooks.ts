import { useCallback, useEffect, useState, useSyncExternalStore } from "react";

/**
 * id of the section you're currently reading ("" above the first one).
 *
 * The current section is the last one whose top has scrolled past a reading line near
 * the top of the screen. This stays correct for short sections, where a "middle of the
 * screen" check would already see the next section. When you click a menu link, that
 * section stays selected until you scroll again yourself, so the highlight never jumps
 * to a neighbour (e.g. a short last section at the bottom of the page). Moving more than a
 * few pixels away from that spot (wheel, touch, keys or dragging the scrollbar) releases it.
 */
export function useActiveSection(ids: string[]): string {
  const [active, setActive] = useState("");
  const key = ids.join("|");

  useEffect(() => {
    const list = key.split("|").filter(Boolean);
    if (list.length === 0) return;
    let pinned: string | null = null;
    let pinnedAt: number | null = null; // scroll position where the click's scroll settled
    let settle = 0;
    let frame = 0;

    const compute = () => {
      frame = 0;
      if (pinned) return;
      const els = list.map((id) => document.getElementById(id)).filter((el): el is HTMLElement => el !== null);
      if (els.length === 0) return;
      const line = Math.min(window.innerHeight * 0.3, 180);
      const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      let current = "";
      for (const el of els) {
        if (el.getBoundingClientRect().top - 1 <= line) current = el.id;
      }
      if (atBottom) current = els[els.length - 1].id;
      setActive(current);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(compute);
    };
    const onScroll = () => {
      if (pinned) {
        if (pinnedAt === null) {
          // Still travelling to the clicked section: wait until the scroll settles.
          window.clearTimeout(settle);
          settle = window.setTimeout(() => (pinnedAt = window.scrollY), 160);
        } else if (Math.abs(window.scrollY - pinnedAt) > 48) {
          // Moved away from the clicked section (wheel, touch, keys or scrollbar): back to normal.
          pinned = null;
          pinnedAt = null;
        }
      }
      schedule();
    };

    // Clicking a link to one of these sections selects it right away and keeps it selected.
    const onClick = (e: MouseEvent) => {
      const link = (e.target as Element | null)?.closest?.("a[href^='#']");
      const id = link?.getAttribute("href")?.slice(1) ?? "";
      if (!list.includes(id)) return;
      pinned = id;
      pinnedAt = null;
      window.clearTimeout(settle);
      // If the page doesn't need to scroll (already there), settle right away.
      settle = window.setTimeout(() => (pinnedAt = window.scrollY), 600);
      setActive(id);
    };
    // Any scrolling the visitor does themselves releases the pin.
    const release = () => {
      if (!pinned || pinnedAt === null) return;
      pinned = null;
      pinnedAt = null;
      schedule();
    };
    const onKey = (e: KeyboardEvent) => {
      if (["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "].includes(e.key)) release();
    };

    compute();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", schedule);
    document.addEventListener("click", onClick);
    window.addEventListener("wheel", release, { passive: true });
    window.addEventListener("touchmove", release, { passive: true });
    window.addEventListener("keydown", onKey);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.clearTimeout(settle);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", schedule);
      document.removeEventListener("click", onClick);
      window.removeEventListener("wheel", release);
      window.removeEventListener("touchmove", release);
      window.removeEventListener("keydown", onKey);
    };
  }, [key]);

  return active;
}

/** Live result of a CSS media query, e.g. useMediaQuery("(hover: none)"). */
export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const mql = window.matchMedia(query);
      mql.addEventListener("change", onChange);
      return () => mql.removeEventListener("change", onChange);
    },
    [query],
  );
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false,
  );
}
