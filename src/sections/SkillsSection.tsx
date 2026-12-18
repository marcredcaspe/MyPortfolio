import type { Portfolio, SectionOf, SkillItem } from "../schema/portfolio";
import { PROFICIENCY, effectOn } from "../schema/constants";
import { techIconOr } from "../lib/techIcons";
import { cn } from "../lib/cn";
import { SectionShell } from "../components/SectionShell";
import { ItemList, useEditor } from "../components/editor-slot";
import { Reveal } from "../components/ui";
import { OrbitMap } from "../components/Redshift3D";

/**
 * Skills: an orbit map (one ring per category, each skill a point sized by level) beside
 * the grouped list of chips with logos. Groups follow the order of first appearance; drag
 * to change. The orbit map can be switched off in the editor (Look & 3D).
 */
export function SkillsSection({
  section,
  index,
  effects,
}: {
  section: SectionOf<"skills">;
  index: number;
  effects?: Portfolio["site"]["effects"];
}) {
  const editor = useEditor();
  const source = editor ? section.items : section.items.filter((s) => s.visible);

  const groups: Array<{ name: string; items: SkillItem[] }> = [];
  for (const skill of source) {
    const name = skill.category.trim() || "Other";
    let group = groups.find((g) => g.name === name);
    if (!group) {
      group = { name, items: [] };
      groups.push(group);
    }
    group.items.push(skill);
  }

  const orbitGroups = groups
    .map((g) => ({ name: g.name, items: g.items.filter((i) => i.visible && i.name.trim()) }))
    .filter((g) => g.items.length > 0);
  const orbit = effectOn(effects, "orbit") && orbitGroups.length > 0;

  return (
    <SectionShell section={section} index={index}>
      <div className={cn("grid gap-10", orbit && "lg:grid-cols-[minmax(0,24rem)_minmax(0,1fr)] xl:grid-cols-[minmax(0,30rem)_minmax(0,1fr)] xl:gap-14")}>
        {orbit && (
          <Reveal className="mx-auto w-full max-w-md lg:sticky lg:top-24 lg:max-w-none lg:self-start">
            <div
              className="relative aspect-square w-full border border-line"
              style={{ background: "radial-gradient(circle at 50% 50%, color-mix(in oklab, var(--accent) 14%, transparent), transparent 60%)" }}
            >
              <OrbitMap groups={orbitGroups} className="absolute inset-0 size-full" />
              <ul
                aria-label="Legend"
                className="absolute bottom-3 left-4 flex flex-wrap gap-x-4 gap-y-1 font-mono text-[0.5625rem] tracking-[0.1em] text-muted uppercase"
              >
                <li className="inline-flex items-center gap-1.5">
                  <span aria-hidden="true" className="size-2.5 rounded-full bg-fg" />
                  Advanced
                </li>
                <li className="inline-flex items-center gap-1.5">
                  <span aria-hidden="true" className="size-2 rounded-full bg-accent" />
                  Intermediate
                </li>
                <li className="inline-flex items-center gap-1.5">
                  <span aria-hidden="true" className="size-1.5 rounded-full border border-muted" />
                  Beginner
                </li>
              </ul>
            </div>
          </Reveal>
        )}

        <div className="min-w-0 space-y-7">
          {groups.map((group, i) => (
            <Reveal key={group.name} delay={Math.min(i, 5) * 0.05}>
              <div className={cn("grid gap-3 border-b border-line pb-6", !orbit && "sm:grid-cols-[13rem_1fr] sm:gap-6")}>
                <div>
                  {orbit && (
                    <p className="font-mono text-[0.625rem] tracking-[0.12em] text-accent-text uppercase">
                      Ring {String(i + 1).padStart(2, "0")}
                    </p>
                  )}
                  <h3 className={cn("font-sans text-lg font-semibold tracking-normal", orbit && "mt-1")}>{group.name}</h3>
                </div>
                <ItemList
                  sectionId={section.id}
                  items={group.items}
                  layout="grid"
                  controls="inline"
                  as="ul"
                  className="flex flex-wrap gap-2"
                  renderItem={(skill) => <SkillChip skill={skill} />}
                />
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </SectionShell>
  );
}

function SkillChip({ skill }: { skill: SkillItem }) {
  const level = PROFICIENCY.indexOf(skill.proficiency) + 1;
  const Icon = techIconOr(skill.name);
  return (
    <span
      title={`${skill.name}: ${skill.proficiency}`}
      className="group inline-flex items-center gap-2 border border-line bg-panel px-3 py-2 text-[0.9375rem] transition-colors hover:border-accent"
    >
      <Icon className="size-4 shrink-0 text-accent-text transition-transform duration-300 group-hover:scale-110" aria-hidden="true" />
      <span className="font-medium">{skill.name || "Untitled skill"}</span>
      <span aria-hidden="true" className="flex items-end gap-0.5 pl-0.5">
        {PROFICIENCY.map((_, n) => (
          <span key={n} className={cn("w-[3px]", n < level ? "bg-accent" : "bg-line")} style={{ height: 4 + n * 2 }} />
        ))}
      </span>
      <span className="sr-only">({skill.proficiency})</span>
    </span>
  );
}
