"use client";

import Image from "next/image";
import { formatDate } from "@/lib/format";
import type { MediaItemDto } from "@/lib/db/queries/photos";

type PhotoGridProps = {
  items: MediaItemDto[];
  hrefFor: (id: string) => string;
  onOpen: (index: number) => void;
};

function groupByMonth(
  items: readonly MediaItemDto[],
): Array<{ month: string; entries: Array<{ item: MediaItemDto; index: number }> }> {
  const groups: Array<{ month: string; entries: Array<{ item: MediaItemDto; index: number }> }> =
    [];
  items.forEach((item, index) => {
    const month = item.takenAt.slice(0, 7);
    const last = groups[groups.length - 1];
    if (last && last.month === month) last.entries.push({ item, index });
    else groups.push({ month, entries: [{ item, index }] });
  });
  return groups;
}

export function isSvg(url: string): boolean {
  return url.toLowerCase().endsWith(".svg");
}

/** Edge-to-edge grid with 2px gaps, grouped by month under sticky headers (Apple Photos). */
export function PhotoGrid({ items, hrefFor, onOpen }: PhotoGridProps): React.ReactElement {
  return (
    <div className="-mx-gutter flex flex-col">
      {groupByMonth(items).map((group) => (
        <section key={group.month} aria-label={formatDate(`${group.month}-01`, "month")}>
          <h2 className="sticky top-[calc(var(--toolbar-height)+env(safe-area-inset-top))] z-10 material px-gutter py-2 text-subheadline font-semibold text-label">
            {formatDate(`${group.month}-01`, "month")}
          </h2>
          <ul className="grid grid-cols-3 gap-0.5 sm:grid-cols-4 lg:grid-cols-6">
            {group.entries.map(({ item, index }) => (
              <li key={item.id} className="relative aspect-square bg-fill">
                <a
                  href={hrefFor(item.id)}
                  onClick={(event) => {
                    event.preventDefault();
                    onOpen(index);
                  }}
                  className="group block size-full focus-visible:outline-offset-[-2px]"
                  aria-label={`${item.title}, ${formatDate(item.takenAt, "medium")}`}
                >
                  <Image
                    src={item.publicUrl}
                    alt={item.caption || item.title}
                    fill
                    sizes="(min-width: 1024px) 16vw, (min-width: 640px) 25vw, 33vw"
                    className="object-cover transition-opacity group-hover:opacity-90"
                    unoptimized={isSvg(item.publicUrl)}
                  />
                </a>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
