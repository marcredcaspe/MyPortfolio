import type { Portfolio, SectionOf } from "../schema/portfolio";
import { paragraphs } from "../lib/sections";
import { cn } from "../lib/cn";
import { Hero, type HeroProps } from "../components/Hero";
import { useEditor } from "../components/editor-slot";
import { EditorHint, Reveal } from "../components/ui";

/**
 * About = the hero (name, photo in the 3D sphere, intro, links) followed by your About
 * text: the first paragraph large, the rest smaller. The menu's "About" link lands here.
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
        "relative pb-16",
        first ? "pt-28 min-[1400px]:pt-24" : "pt-16",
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
        <Reveal className={editor ? "mt-6" : "mt-24"}>
          <h2 className="sr-only">{section.title || "About"}</h2>
          <div className="relative max-w-4xl space-y-6 border-l-2 border-accent pl-6 sm:pl-8">
            {paras.map((p, i) => (
              <p
                key={i}
                className={
                  i === 0
                    ? "text-xl leading-relaxed font-medium text-fg sm:text-[1.75rem] sm:leading-[1.45]"
                    : "max-w-3xl text-base leading-8 text-muted sm:text-lg"
                }
              >
                {p}
              </p>
            ))}
          </div>
        </Reveal>
      )}
    </section>
  );
}
