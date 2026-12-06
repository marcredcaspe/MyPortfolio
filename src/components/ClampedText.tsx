import { useLayoutEffect, useRef, useState } from "react";

/**
 * Shows at most `lines` lines of text. When it doesn't fit, the text is cut at a word
 * and ends with "… Read full…" (a red button). Always takes the same height, so cards line up.
 */
export function ClampedText({
  text,
  lines = 4,
  onMore,
  moreLabel,
  className,
}: {
  text: string;
  lines?: number;
  onMore: () => void;
  /** Accessible name for the button, e.g. "Read the full Hollow Pines project". */
  moreLabel: string;
  className?: string;
}) {
  const ref = useRef<HTMLParagraphElement>(null);
  const [cut, setCut] = useState<number | null>(null); // null = the whole text fits

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    let frame = 0;

    const measure = () => {
      frame = 0;
      const width = el.clientWidth;
      if (!width) return;
      // Measure on an invisible copy, so React's own nodes are never touched.
      const probe = el.cloneNode(true) as HTMLParagraphElement;
      Object.assign(probe.style, { position: "absolute", visibility: "hidden", left: "0", top: "0", width: `${width}px`, minHeight: "0" });
      el.parentElement?.appendChild(probe);
      const textNode = probe.querySelector<HTMLElement>("[data-text]");
      const more = probe.querySelector<HTMLElement>("[data-more]");
      if (!textNode || !more) {
        probe.remove();
        return;
      }
      const max = parseFloat(getComputedStyle(probe).lineHeight) * lines + 1;
      const fits = () => probe.getBoundingClientRect().height <= max;

      textNode.textContent = text;
      more.hidden = true;
      if (fits()) {
        probe.remove();
        setCut(null);
        return;
      }
      more.hidden = false;
      let lo = 0;
      let hi = text.length;
      while (lo < hi) {
        const mid = Math.ceil((lo + hi) / 2);
        textNode.textContent = `${cutAt(text, mid)}… `;
        if (fits()) lo = mid;
        else hi = mid - 1;
      }
      probe.remove();
      setCut(lo);
    };

    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    measure();
    let lastWidth = el.clientWidth;
    const ro = new ResizeObserver(() => {
      if (el.clientWidth !== lastWidth) {
        lastWidth = el.clientWidth;
        schedule();
      }
    });
    ro.observe(el);
    void document.fonts?.ready.then(schedule);
    return () => {
      ro.disconnect();
      if (frame) cancelAnimationFrame(frame);
    };
  }, [text, lines]);

  const shown = cut === null ? text : `${cutAt(text, cut)}… `;

  return (
    <p ref={ref} className={className} style={{ minHeight: `calc(${lines} * 1lh)` }}>
      <span data-text="">{shown}</span>
      <button
        type="button"
        data-more=""
        hidden={cut === null}
        onClick={onMore}
        aria-label={moreLabel}
        className="inline font-semibold whitespace-nowrap text-accent-text underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-accent"
      >
        Read full…
      </button>
    </p>
  );
}

/** First `n` characters, backed up to the end of the last whole word. */
function cutAt(text: string, n: number): string {
  if (n >= text.length) return text;
  const slice = text.slice(0, n);
  const space = slice.lastIndexOf(" ");
  return (space > n * 0.6 ? slice.slice(0, space) : slice).replace(/[\s,.;:–—-]+$/, "");
}
