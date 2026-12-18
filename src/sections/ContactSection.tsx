import { LuArrowUpRight, LuPhone } from "react-icons/lu";
import type { Portfolio, SectionOf } from "../schema/portfolio";
import { SectionShell } from "../components/SectionShell";
import { SocialIcon, prettyUrl, socialLabel } from "../components/SocialIcon";
import { ExternalLink, Reveal } from "../components/ui";

/** First sentence of the message becomes the big headline; the rest sits under it. */
function splitMessage(message: string): { headline: string; rest: string } {
  const text = message.trim();
  const m = /^(.+?[.?!])\s+([\s\S]+)$/.exec(text);
  return m ? { headline: m[1], rest: m[2].trim() } : { headline: text, rest: "" };
}

/** Headline with its last word in red. */
function Headline({ text }: { text: string }) {
  const cut = text.lastIndexOf(" ");
  if (cut < 0) return <span className="text-accent">{text}</span>;
  return (
    <>
      {text.slice(0, cut + 1)}
      <span className="text-accent">{text.slice(cut + 1)}</span>
    </>
  );
}

/**
 * Contact (Redshift): your message's first sentence as a big headline, the rest below,
 * a large email link underlined in red, and square cards for your social profiles.
 */
export function ContactSection({ section, index, data }: { section: SectionOf<"contact">; index: number; data: Portfolio }) {
  const { contact } = data;
  const socials = contact.socials.filter((s) => s.visible && s.url.trim());
  const message = splitMessage(contact.message);

  return (
    <SectionShell section={section} index={index}>
      <Reveal>
        <div className="relative overflow-hidden border border-line bg-linear-to-br from-panel to-bg p-6 sm:p-10 lg:p-16">
          <div aria-hidden="true" className="pointer-events-none absolute -top-32 -right-32 size-[26rem] rounded-full border border-accent opacity-50" />
          <div aria-hidden="true" className="pointer-events-none absolute -top-10 -right-10 size-64 rounded-full border border-dashed border-accent-text opacity-50" />

          <div className="relative">
            {message.headline && (
              <p className="max-w-4xl font-display text-[clamp(2.25rem,5.6vw,5.25rem)] leading-none font-extrabold tracking-[-0.035em]">
                <Headline text={message.headline} />
              </p>
            )}
            {message.rest && <p className="mt-6 max-w-2xl text-lg text-muted sm:text-xl">{message.rest}</p>}

            <div className="mt-10 flex flex-wrap items-end justify-between gap-8">
              <div className="flex min-w-0 flex-col gap-4">
                {contact.email && (
                  <a
                    href={`mailto:${contact.email}`}
                    className="group inline-flex max-w-full items-center gap-3 border-b-2 border-accent pb-2 font-display text-[clamp(1.125rem,2.6vw,2.25rem)] font-semibold break-all transition-colors hover:text-accent"
                  >
                    {contact.email}
                    <LuArrowUpRight
                      className="size-[1em] shrink-0 text-accent transition-transform group-hover:-translate-y-1 group-hover:translate-x-1 motion-reduce:transition-none"
                      aria-hidden="true"
                    />
                  </a>
                )}
                {contact.phone && (
                  <a href={`tel:${contact.phone.replace(/[^\d+]/g, "")}`} className="btn btn-glass w-fit">
                    <LuPhone className="size-4" aria-hidden="true" />
                    {contact.phone}
                  </a>
                )}
              </div>

              {socials.length > 0 && (
                <ul aria-label="Social profiles" className="flex flex-wrap gap-3">
                  {socials.map((s) => (
                    <li key={s.id}>
                      <ExternalLink href={s.url} className="lift flex min-h-14 min-w-[12rem] items-center gap-3 border border-line bg-bg/40 px-4 py-3">
                        <SocialIcon platform={s.platform} className="size-5 shrink-0 text-accent" />
                        <span className="min-w-0">
                          <span className="block font-semibold">{socialLabel(s)}</span>
                          <span className="block truncate font-mono text-[0.6875rem] text-muted">{prettyUrl(s.url)}</span>
                        </span>
                        <LuArrowUpRight className="ml-auto size-4 shrink-0 text-muted" aria-hidden="true" />
                      </ExternalLink>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      </Reveal>
    </SectionShell>
  );
}
