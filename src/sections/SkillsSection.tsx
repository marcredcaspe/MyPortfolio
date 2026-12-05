import type { SectionOf, SkillItem } from "../schema/portfolio";
import { PROFICIENCY } from "../schema/constants";
import { techIconOr } from "../lib/techIcons";
import { cn } from "../lib/cn";
import { SectionShell } from "../components/SectionShell";
import { ItemList, useEditor } from "../components/editor-slot";
import { Reveal } from "../components/ui";

/** Stack chips with logos, grouped by category (order of first appearance; drag to change). */
export function SkillsSection({ section, index }: { section: SectionOf<"skills">; index: number }) {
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

  return (
    <SectionShell section={section} index={index} note={`${source.length} total`}>
      <div className="space-y-6">
        {groups.map((group, i) => (
          <Reveal key={group.name} delay={Math.min(i, 5) * 0.05}>
            <div className="grid gap-3 sm:grid-cols-[11rem_1fr] sm:gap-6">
              <h3 className="pt-2 font-mono text-[0.6875rem] font-normal tracking-wider text-muted uppercase">{group.name}</h3>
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
    </SectionShell>
  );
}

function SkillChip({ skill }: { skill: SkillItem }) {
  const level = PROFICIENCY.indexOf(skill.proficiency) + 1;
  const Icon = techIconOr(skill.name);
  return (
    <span
      title={`${skill.name}: ${skill.proficiency}`}
      className="group inline-flex items-center gap-2 rounded-xl border border-line bg-subtle px-3 py-2 text-sm transition-colors hover:border-accent/50"
    >
      <Icon className="size-4 shrink-0 text-accent-text transition-transform duration-300 group-hover:scale-110" aria-hidden="true" />
      <span className="font-medium">{skill.name || "Untitled skill"}</span>
      <span aria-hidden="true" className="flex items-end gap-0.5 pl-0.5">
        {PROFICIENCY.map((_, n) => (
          <span key={n} className={cn("w-1 rounded-full", n < level ? "bg-accent" : "bg-line")} style={{ height: 4 + n * 2 }} />
        ))}
      </span>
      <span className="sr-only">({skill.proficiency})</span>
    </span>
  );
}
