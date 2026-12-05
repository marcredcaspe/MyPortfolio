import { LuArrowUpRight } from "react-icons/lu";
import type { SectionOf } from "../schema/portfolio";
import { formatDate, formatRange } from "../lib/sections";
import { SectionShell } from "../components/SectionShell";
import { ItemList } from "../components/editor-slot";
import { ListRow, yearOf } from "../components/ListRow";
import { ExternalLink } from "../components/ui";

/* Experience, education and seminars as compact rows: year · title · organization. Click to expand. */

const LIST = "divide-y divide-line border-y border-line";

export function ExperienceSection({ section, index }: { section: SectionOf<"experience">; index: number }) {
  return (
    <SectionShell section={section} index={index}>
      <ItemList
        sectionId={section.id}
        items={section.items}
        layout="list"
        controls="inline"
        as="ul"
        className={LIST}
        renderItem={(e) => {
          const highlights = e.highlights.filter((h) => h.trim());
          const range = formatRange(e.start, e.end);
          return (
            <ListRow year={yearOf(e.start) || yearOf(e.end)} title={e.role || "Untitled role"} org={e.org}>
              {(highlights.length > 0 || range) && (
                <>
                  {range && <p className="font-mono text-xs text-muted">{range}</p>}
                  {highlights.length > 0 && (
                    <ul className="mt-2 space-y-1.5 text-sm text-muted">
                      {highlights.map((h, i) => (
                        <li key={i} className="flex gap-2.5">
                          <span aria-hidden="true" className="mt-2 size-1 shrink-0 rounded-full bg-accent" />
                          <span>{h}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </>
              )}
            </ListRow>
          );
        }}
      />
    </SectionShell>
  );
}

export function EducationSection({ section, index }: { section: SectionOf<"education">; index: number }) {
  return (
    <SectionShell section={section} index={index}>
      <ItemList
        sectionId={section.id}
        items={section.items}
        layout="list"
        controls="inline"
        as="ul"
        className={LIST}
        renderItem={(e) => {
          const range = formatRange(e.start, e.end);
          return (
            <ListRow year={yearOf(e.start) || yearOf(e.end)} title={e.degree || "Untitled program"} org={e.school}>
              {(e.details || range) && (
                <>
                  {range && <p className="font-mono text-xs text-muted">{range}</p>}
                  {e.details && <p className="mt-2 text-sm whitespace-pre-line text-muted">{e.details}</p>}
                </>
              )}
            </ListRow>
          );
        }}
      />
    </SectionShell>
  );
}

export function SeminarsSection({ section, index }: { section: SectionOf<"seminars">; index: number }) {
  return (
    <SectionShell section={section} index={index}>
      <ItemList
        sectionId={section.id}
        items={section.items}
        layout="list"
        controls="inline"
        as="ul"
        className={LIST}
        renderItem={(s) => (
          <ListRow year={yearOf(s.date)} title={s.title || "Untitled seminar"} org={s.organizer}>
            {(s.date || s.location || s.certificateUrl) && (
              <>
                <p className="font-mono text-xs text-muted">{[formatDate(s.date), s.location].filter(Boolean).join(" · ")}</p>
                {s.certificateUrl && (
                  <ExternalLink href={s.certificateUrl} className="link mt-2 inline-flex items-center gap-1 text-sm">
                    View certificate
                    <LuArrowUpRight className="size-4" aria-hidden="true" />
                  </ExternalLink>
                )}
              </>
            )}
          </ListRow>
        )}
      />
    </SectionShell>
  );
}
