import type { Portfolio, SectionOf } from "../schema/portfolio";
import { paragraphs } from "../lib/sections";
import { cn } from "../lib/cn";
import { Hero, type HeroProps } from "../components/Hero";
import { useEditor } from "../components/editor-slot";
import { EditorHint, Reveal } from "../components/ui";

/**
 * About = your intro card (photo, name, headline, chips, links, tech strip)
 * followed by your About text. The menu's "About" link lands here.
 */
export function AboutSection({
  section,
  data,
  hero,
  first,
}: {
  section: SectionOf<"about">;
  data: Portfolio;
  hero: HeroProps;
  first: boolean;
}) {
  const editor = useEditor();
  const paras = paragraphs(data.profile.about);

  return (
    <section
      id={section.id}
      aria-labelledby="hero-name"
      className={cn(
        "relative pb-10",
        first ? "pt-28 lg:pt-20" : "pt-14",
        editor && !section.visible && "opacity-55",
      )}
    >
      <Hero {...hero} />

      {editor && (
        <div className="mt-10">
          <editor.SectionToolbar section={section} />
        </div>
      )}

      {paras.length === 0 ? (
        editor && <EditorHint>No About text yet. Use “Edit profile” to write one.</EditorHint>
      ) : (
        <Reveal className={editor ? "" : "mt-12"}>
          <h2 className="sr-only">{section.title || "About"}</h2>
          <div className="relative space-y-4 border-l-2 border-accent/60 pl-5 text-base leading-8 text-muted sm:pl-6 sm:text-[1.0625rem]">
            {paras.map((p, i) => (
              <p key={i} className={i === 0 ? "text-fg" : undefined}>
                {p}
              </p>
            ))}
          </div>
        </Reveal>
      )}
    </section>
  );
}
