import { useId, useState } from "react";
import { LuArrowUpRight, LuMaximize2 } from "react-icons/lu";
import type { CustomItem, SectionOf } from "../schema/portfolio";
import { formatDate, initials } from "../lib/sections";
import { useMediaUrl } from "../lib/media";
import { SectionShell } from "../components/SectionShell";
import { ItemList } from "../components/editor-slot";
import { Timeline, TimelineCard } from "../components/Timeline";
import { Modal } from "../components/Modal";
import { CloseButton, ExternalLink } from "../components/ui";

/** Sections you create in the editor. The layout is chosen per section: cards, timeline, list or gallery. */
export function CustomSection({ section, index }: { section: SectionOf<"custom">; index: number }) {
  return (
    <SectionShell section={section} index={index}>
      {section.layout === "timeline" ? (
        <Timeline
          sectionId={section.id}
          items={section.items}
          renderItem={(item) => (
            <TimelineCard title={item.title || "Untitled"} subtitle={item.subtitle} meta={formatDate(item.date)}>
              <Details item={item} />
            </TimelineCard>
          )}
        />
      ) : section.layout === "list" ? (
        <div className="glass rounded-3xl p-2 sm:p-3">
          <ItemList
            sectionId={section.id}
            items={section.items}
            layout="list"
            as="ul"
            className="divide-y divide-line"
            renderItem={(item) => (
              <div className="flex flex-col gap-1 px-3 py-4 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6 sm:px-4">
                <div className="min-w-0">
                  <h3 className="font-semibold">{item.title || "Untitled"}</h3>
                  {item.subtitle && <p className="text-sm text-muted">{item.subtitle}</p>}
                  <Details item={item} compact />
                </div>
                {item.date && <span className="shrink-0 font-mono text-xs text-muted">{formatDate(item.date)}</span>}
              </div>
            )}
          />
        </div>
      ) : section.layout === "gallery" ? (
        <ItemList
          sectionId={section.id}
          items={section.items}
          layout="grid"
          as="ul"
          className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 lg:grid-cols-3"
          renderItem={(item) => <GalleryTile item={item} />}
        />
      ) : (
        <ItemList
          sectionId={section.id}
          items={section.items}
          layout="grid"
          as="ul"
          className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
          itemClassName="h-full"
          renderItem={(item) => <CardTile item={item} />}
        />
      )}
    </SectionShell>
  );
}

function Details({ item, compact = false }: { item: CustomItem; compact?: boolean }) {
  return (
    <>
      {item.description && <p className={compact ? "mt-1 text-sm text-muted" : "mt-3 whitespace-pre-line text-muted"}>{item.description}</p>}
      {item.url && (
        <ExternalLink href={item.url} className="link mt-2 inline-flex items-center gap-1 text-sm">
          Open link
          <LuArrowUpRight className="size-4" aria-hidden="true" />
        </ExternalLink>
      )}
    </>
  );
}

function CardTile({ item }: { item: CustomItem }) {
  const image = useMediaUrl(item.image);
  return (
    <div className="glass lift spotlight relative flex h-full flex-col overflow-hidden rounded-3xl">
      {image && <img src={image} alt="" loading="lazy" decoding="async" className="aspect-[16/10] w-full object-cover" />}
      <div className="flex flex-1 flex-col p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <h3 className="font-semibold">{item.title || "Untitled"}</h3>
          {item.date && <span className="font-mono text-xs text-muted">{formatDate(item.date)}</span>}
        </div>
        {item.subtitle && <p className="mt-1 text-sm text-accent-text">{item.subtitle}</p>}
        <Details item={item} />
      </div>
    </div>
  );
}

function GalleryTile({ item }: { item: CustomItem }) {
  const [open, setOpen] = useState(false);
  const titleId = useId();
  const image = useMediaUrl(item.image);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`Open ${item.title || "image"}`}
        className="glass lift group relative block aspect-[4/3] w-full overflow-hidden rounded-3xl text-left"
      >
        {image ? (
          <img
            src={image}
            alt=""
            loading="lazy"
            decoding="async"
            className="absolute inset-0 size-full object-cover transition-transform duration-700 group-hover:scale-[1.04] motion-reduce:transition-none"
          />
        ) : (
          <span aria-hidden="true" className="absolute inset-0 flex items-center justify-center font-display text-4xl font-bold text-muted">
            {initials(item.title || "Image")}
          </span>
        )}
        <span className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 bg-linear-to-t from-black/75 to-transparent p-4 pt-12 text-white">
          <span className="min-w-0">
            <span className="block truncate font-semibold">{item.title || "Untitled"}</span>
            {item.subtitle && <span className="block truncate text-sm text-white/80">{item.subtitle}</span>}
          </span>
          <LuMaximize2 className="size-4 shrink-0 opacity-80" aria-hidden="true" />
        </span>
      </button>
      <Modal open={open} onClose={() => setOpen(false)} labelledBy={titleId} size="xl">
        <div className="flex items-center justify-between gap-3 py-2 pr-2 pl-5">
          <h2 id={titleId} className="truncate font-semibold">
            {item.title || "Untitled"}
          </h2>
          <CloseButton onClick={() => setOpen(false)} />
        </div>
        <div className="overflow-y-auto">
          {image && <img src={image} alt={item.title} className="max-h-[70dvh] w-full bg-black object-contain" />}
          {(item.description || item.url || item.date) && (
            <div className="p-5">
              {item.date && <p className="font-mono text-xs text-muted">{formatDate(item.date)}</p>}
              <Details item={item} />
            </div>
          )}
        </div>
      </Modal>
    </>
  );
}
