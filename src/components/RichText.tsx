import { Fragment } from "react";
import { CHIP_ICONS, techIcon } from "../lib/techIcons";

/*
 * Renders text with inline chips, Bryl-Lim style:
 *   "I'm an {{school:IT student}} who builds {{web:web apps}} with {{Python}}."
 * {{icon:label}} uses an icon from CHIP_ICONS (code, web, mobile, ai, ml, data, security,
 * cloud, server, design, network, school, rocket, idea, bug, terminal).
 * {{label}} alone shows the tech logo if it's a known technology, otherwise a plain chip.
 */

const TOKEN = /\{\{(?:([a-z]+):)?([^}]+)\}\}/g;

export function RichText({ text }: { text: string }) {
  const parts: Array<string | { icon: string | undefined; label: string }> = [];
  let last = 0;
  for (const m of text.matchAll(TOKEN)) {
    const at = m.index ?? 0;
    if (at > last) parts.push(text.slice(last, at));
    parts.push({ icon: m[1], label: m[2].trim() });
    last = at + m[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));

  return (
    <>
      {parts.map((part, i) => {
        if (typeof part === "string") return <Fragment key={i}>{part}</Fragment>;
        const Icon = (part.icon ? CHIP_ICONS[part.icon] : undefined) ?? techIcon(part.label);
        return (
          <span
            key={i}
            className="mx-0.5 inline-flex translate-y-[-1px] items-center gap-1.5 rounded-lg border border-line bg-subtle px-2 py-0.5 align-middle text-[0.9em] leading-6 font-medium text-fg"
          >
            {Icon && <Icon className="size-3.5 shrink-0 text-accent-text" aria-hidden="true" />}
            {part.label}
          </span>
        );
      })}
    </>
  );
}

/** Plain-text version (for meta tags, alt text): chips become their labels. */
export function stripChips(text: string): string {
  return text.replace(TOKEN, (_, __, label: string) => label.trim());
}
