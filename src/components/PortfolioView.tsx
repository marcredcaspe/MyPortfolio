import { useEffect } from "react";
import { LuArrowUp } from "react-icons/lu";
import type { Portfolio, SkillItem } from "../schema/portfolio";
import { SECTION_META, isSectionShown } from "../lib/sections";
import { SectionRenderer } from "../sections/SectionRenderer";
import { Background } from "./Background";
import { Hero, type HeroProps } from "./Hero";
import { Navbar } from "./Navbar";
import { FloatingNav } from "./FloatingNav";
import { useEditor } from "./editor-slot";
import { useMediaUrl } from "../lib/media";
import { ScrollProgress } from "./ScrollProgress";

/**
 * The whole portfolio page, rendered as-is by the public site and inside the editor.
 * Wide screens: the looping section menu on the left and a wide content column.
 * Phones/tablets: a floating top navbar.
 */
export function PortfolioView({ data, belowEditorBar = false }: { data: Portfolio; belowEditorBar?: boolean }) {
  const editor = useEditor();
  const avatar = useMediaUrl(data.profile.avatar);
  // The editor shows every section (hidden ones dimmed); the public site only shows visible, non-empty ones.
  const sections = data.sections.filter((s) => (editor ? true : isSectionShown(s, data)));
  const live = sections.filter((s) => isSectionShown(s, data));

  const nav = live.map((s) => ({ id: s.id, label: s.title || SECTION_META[s.type].label, type: s.type }));
  const projects = live.find((s) => s.type === "projects");
  const contact = live.find((s) => s.type === "contact");

  const skills: SkillItem[] = live.flatMap((s) => (s.type === "skills" ? s.items.filter((i) => i.visible) : []));
  const hero: HeroProps = {
    data,
    projectsHref: projects ? `#${projects.id}` : null,
    contactHref: contact ? `#${contact.id}` : null,
    skills,
  };
  const hasAbout = sections.some((s) => s.type === "about");
  useSpotlight();
  let counter = 0;

  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[200] focus:bg-bg focus:px-4 focus:py-2 focus:text-fg"
      >
        Skip to content
      </a>
      <Background />
      {!editor && <ScrollProgress />}
      <Navbar
        name={data.profile.name}
        avatar={avatar}
        items={nav.map((n) => ({ label: n.label, href: `#${n.id}` }))}
        cta={contact ? { label: "Get in touch", href: `#${contact.id}` } : null}
        belowEditorBar={belowEditorBar}
      />
      <FloatingNav
        data={data}
        items={nav}
        cta={contact ? { label: "Get in touch", href: `#${contact.id}` } : null}
        belowEditorBar={belowEditorBar}
      />
      <div className="relative overflow-x-clip min-[1400px]:pl-[19rem]">
        <main id="main" tabIndex={-1} className="mx-auto max-w-[76rem] px-5 outline-none sm:px-8 lg:px-10">
          <span id="top" aria-hidden="true" className="block h-0" />
          {!hasAbout && (
            <div className="pt-28 pb-16 min-[1400px]:pt-24">
              <Hero {...hero} />
            </div>
          )}
          {sections.map((section) => {
            const number = section.type === "about" ? 0 : ++counter;
            return (
              <SectionRenderer
                key={section.id}
                section={section}
                index={Math.max(0, number - 1)}
                data={data}
                hero={hero}
                first={section.id === sections[0]?.id}
              />
            );
          })}
        </main>
        <footer className="mx-auto mt-8 max-w-[76rem] px-5 pb-10 sm:px-8 lg:px-10">
          <div className="flex flex-col items-center justify-between gap-4 border-t border-line pt-6 font-mono text-[0.6875rem] tracking-[0.04em] text-muted sm:flex-row">
            <p>
              Copyright © {new Date().getFullYear()} {data.profile.name}. All rights reserved.
            </p>
            <a href="#top" className="inline-flex min-h-11 items-center gap-1.5 px-2 tracking-[0.1em] uppercase transition-colors hover:text-accent">
              Back to top
              <LuArrowUp className="size-3.5" aria-hidden="true" />
            </a>
          </div>
        </footer>
      </div>
    </>
  );
}

/**
 * Cards with the `spotlight` class get a soft red glow that follows the pointer.
 * One listener for the whole page; it only writes two CSS variables on the hovered card.
 */
function useSpotlight() {
  useEffect(() => {
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const onMove = (e: PointerEvent) => {
      const card = (e.target as Element | null)?.closest?.<HTMLElement>(".spotlight");
      if (!card) return;
      const r = card.getBoundingClientRect();
      card.style.setProperty("--mx", `${e.clientX - r.left}px`);
      card.style.setProperty("--my", `${e.clientY - r.top}px`);
    };
    document.addEventListener("pointermove", onMove, { passive: true });
    return () => document.removeEventListener("pointermove", onMove);
  }, []);
}
