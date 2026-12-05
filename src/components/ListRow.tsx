import type { ReactNode } from "react";
import { LuChevronDown } from "react-icons/lu";

/*
 * Compact one-line entry (year · title · organization), inspired by the experience list on
 * Bryl Lim's site. Rows with extra details expand in place (native <details>, keyboard friendly).
 */
export function ListRow({
  year,
  title,
  org,
  children,
}: {
  year: string;
  title: string;
  org?: string;
  children?: ReactNode;
}) {
  const head = (expandable: boolean) => (
    <>
      <span className="font-mono text-xs text-muted tabular-nums">{year || "—"}</span>
      <span className="min-w-0">
        <span className="block font-medium text-fg">{title}</span>
        {org && <span className="block text-sm text-muted sm:hidden">{org}</span>}
      </span>
      <span className="hidden max-w-[16rem] truncate text-right text-sm text-muted sm:block">{org}</span>
      {expandable ? (
        <LuChevronDown className="size-4 self-center text-muted transition-transform group-open:rotate-180" aria-hidden="true" />
      ) : (
        <span aria-hidden="true" />
      )}
    </>
  );
  const grid = "grid grid-cols-[3.75rem_1fr_1rem] items-baseline gap-x-4 px-2 py-3.5 sm:grid-cols-[4.5rem_1fr_auto_1rem]";

  if (!children) {
    return <div className={`${grid} w-full rounded-xl transition-colors hover:bg-subtle`}>{head(false)}</div>;
  }
  return (
    <details className="group w-full rounded-xl transition-colors hover:bg-subtle open:bg-subtle">
      <summary className={`${grid} list-none [&::-webkit-details-marker]:hidden`}>
        {head(true)}
      </summary>
      <div className="px-2 pb-4 sm:pl-[calc(4.5rem+1rem+0.5rem)]">{children}</div>
    </details>
  );
}

/** First 4-digit year in a date string ("2025-06" → "2025"). */
export function yearOf(value: string): string {
  return /\d{4}/.exec(value)?.[0] ?? "";
}
