import { LuAward } from "react-icons/lu";
import type { SectionOf } from "../schema/portfolio";
import { formatDate } from "../lib/sections";
import { techIconOr } from "../lib/techIcons";
import { SectionShell } from "../components/SectionShell";
import { ItemList } from "../components/editor-slot";
import { ExternalLink } from "../components/ui";

/** Certification cards: issuer logo, name, issuer, and a "( verify )" link. */
export function CertificationsSection({ section, index }: { section: SectionOf<"certifications">; index: number }) {
  return (
    <SectionShell section={section} index={index}>
      <ItemList
        sectionId={section.id}
        items={section.items}
        layout="grid"
        as="ul"
        className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 md:grid-cols-3 xl:grid-cols-4"
        itemClassName="h-full"
        renderItem={(c) => {
          const Icon = techIconOr(c.issuer, LuAward);
          return (
            <div className="glass lift spotlight relative flex h-full flex-col items-center overflow-hidden rounded-2xl px-5 py-6 text-center">
              <span className="flex size-11 items-center justify-center rounded-xl border border-line bg-subtle">
                <Icon className="size-5 text-accent-text" aria-hidden="true" />
              </span>
              <h3 className="mt-4 text-[0.9375rem] leading-snug font-semibold">{c.name || "Untitled certification"}</h3>
              {c.issuer && <p className="mt-1.5 font-mono text-[0.6875rem] tracking-wider text-muted uppercase">{c.issuer}</p>}
              {c.date && <p className="mt-1 font-mono text-[0.6875rem] text-muted">{formatDate(c.date)}</p>}
              {c.credentialId && <p className="mt-1 font-mono text-[0.6875rem] break-all text-muted">ID {c.credentialId}</p>}
              <div className="mt-auto pt-4">
                {c.url && (
                  <ExternalLink
                    href={c.url}
                    label={`Verify ${c.name}`}
                    className="font-mono text-xs tracking-wider text-muted uppercase transition-colors hover:text-accent-text"
                  >
                    ( verify )
                  </ExternalLink>
                )}
              </div>
            </div>
          );
        }}
      />
    </SectionShell>
  );
}
