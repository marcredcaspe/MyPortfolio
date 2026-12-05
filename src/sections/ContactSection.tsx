import { LuArrowUpRight, LuMail, LuPhone } from "react-icons/lu";
import type { Portfolio, SectionOf } from "../schema/portfolio";
import { SectionShell } from "../components/SectionShell";
import { SocialIcon, prettyUrl, socialLabel } from "../components/SocialIcon";
import { ExternalLink, GlassCard, Reveal } from "../components/ui";

export function ContactSection({ section, index, data }: { section: SectionOf<"contact">; index: number; data: Portfolio }) {
  const { contact } = data;
  const socials = contact.socials.filter((s) => s.visible && s.url.trim());

  return (
    <SectionShell section={section} index={index}>
      <Reveal>
        <GlassCard className="spotlight relative overflow-hidden p-6 sm:p-10">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-28 -right-28 size-80 rounded-full opacity-35 blur-3xl"
            style={{ background: "var(--accent)" }}
          />
          <div className="relative grid gap-10 lg:grid-cols-[1.2fr_1fr]">
            <div>
              {contact.message && (
                <p className="font-display text-2xl leading-snug font-semibold sm:text-3xl">{contact.message}</p>
              )}
              <div className="mt-8 flex flex-wrap gap-3">
                {contact.email && (
                  <a href={`mailto:${contact.email}`} className="btn btn-primary">
                    <LuMail className="size-4" aria-hidden="true" />
                    Email me
                  </a>
                )}
                {contact.phone && (
                  <a href={`tel:${contact.phone.replace(/[^\d+]/g, "")}`} className="btn btn-glass">
                    <LuPhone className="size-4" aria-hidden="true" />
                    {contact.phone}
                  </a>
                )}
              </div>
              {contact.email && <p className="mt-4 font-mono text-sm break-all text-muted">{contact.email}</p>}
            </div>

            {socials.length > 0 && (
              <ul aria-label="Social profiles" className="grid content-start gap-3 sm:grid-cols-2 lg:grid-cols-1">
                {socials.map((s) => (
                  <li key={s.id}>
                    <ExternalLink
                      href={s.url}
                      className="lift flex min-h-14 items-center gap-3 rounded-2xl border border-line bg-subtle px-4 py-3"
                    >
                      <SocialIcon platform={s.platform} className="size-5 shrink-0 text-accent-text" />
                      <span className="min-w-0">
                        <span className="block font-medium">{socialLabel(s)}</span>
                        <span className="block truncate text-sm text-muted">{prettyUrl(s.url)}</span>
                      </span>
                      <LuArrowUpRight className="ml-auto size-4 shrink-0 text-muted" aria-hidden="true" />
                    </ExternalLink>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </GlassCard>
      </Reveal>
    </SectionShell>
  );
}
