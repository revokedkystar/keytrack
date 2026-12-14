"use client";

import { Pin, Search } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useId, useState } from "react";
import { cn } from "@/lib/cn";
import { formatDate } from "@/lib/format";
import type { DiaryListItemDto } from "@/lib/db/queries/diary";
import { ICON_PROPS_SMALL } from "@/components/ui/icon";

type EntryFeedProps = { entries: DiaryListItemDto[]; tags: string[] };

type Section = { title: string; entries: DiaryListItemDto[] };

function matches(entry: DiaryListItemDto, query: string, tag: string | null): boolean {
  if (tag && !entry.tags.includes(tag)) return false;
  if (!query) return true;
  const needle = query.toLowerCase();
  return entry.title.toLowerCase().includes(needle) || entry.excerpt.toLowerCase().includes(needle);
}

function sectionsFor(entries: readonly DiaryListItemDto[]): Section[] {
  const pinned = entries.filter((entry) => entry.isPinned);
  const sections: Section[] = pinned.length ? [{ title: "Pinned", entries: pinned }] : [];
  for (const entry of entries) {
    if (entry.isPinned) continue;
    const title = formatDate(`${entry.entryDate.slice(0, 7)}-01`, "month");
    const last = sections[sections.length - 1];
    if (last && last.title === title) last.entries.push(entry);
    else sections.push({ title, entries: [entry] });
  }
  return sections;
}

/** Notes-style list with instant search and tag filtering over the loaded entries. */
export function EntryFeed({ entries, tags }: EntryFeedProps): React.ReactElement {
  const pathname = usePathname();
  const searchId = useId();
  const [query, setQuery] = useState("");
  const [activeTag, setActiveTag] = useState<string | null>(null);
  const visible = entries.filter((entry) => matches(entry, query.trim(), activeTag));

  return (
    <div className="flex flex-col gap-3">
      <div className="relative">
        <label htmlFor={searchId} className="sr-only">
          Search entries
        </label>
        <Search
          {...ICON_PROPS_SMALL}
          aria-hidden
          className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-label-secondary"
        />
        <input
          id={searchId}
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search"
          className="h-control w-full rounded-control bg-fill pr-3 pl-8 text-body text-label placeholder:text-label-secondary"
        />
      </div>

      {tags.length > 0 ? (
        <div
          role="group"
          aria-label="Filter by tag"
          className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1"
        >
          {tags.map((tag) => {
            const isActive = activeTag === tag;
            return (
              <button
                key={tag}
                type="button"
                aria-pressed={isActive}
                onClick={() => setActiveTag(isActive ? null : tag)}
                className={cn(
                  "h-8 shrink-0 press rounded-md px-2.5 text-footnote font-medium",
                  isActive
                    ? "bg-accent-tint text-accent-text"
                    : "bg-fill text-label-secondary hover:bg-fill-strong",
                )}
              >
                {tag}
              </button>
            );
          })}
        </div>
      ) : null}

      {visible.length === 0 ? (
        <p className="px-1 py-6 text-center text-subheadline text-label-secondary">
          No entries match.
        </p>
      ) : (
        sectionsFor(visible).map((section) => (
          <section key={section.title} aria-label={section.title} className="flex flex-col gap-1.5">
            <h2 className="px-1 text-footnote font-semibold text-label-secondary">
              {section.title}
            </h2>
            <ul className="overflow-hidden rounded-card bg-surface">
              {section.entries.map((entry) => {
                const href = `/diary/${entry.id}`;
                const isSelected = pathname === href;
                return (
                  <li key={entry.id} className="group/row">
                    <Link
                      href={href}
                      aria-current={isSelected ? "page" : undefined}
                      className={cn(
                        "relative flex flex-col gap-0.5 px-4 py-3 transition-colors",
                        "after:absolute after:right-0 after:bottom-0 after:left-4 after:h-px after:scale-y-50 after:bg-separator group-last/row:after:hidden",
                        isSelected ? "bg-accent-tint" : "hover:bg-fill",
                      )}
                    >
                      <span className="flex items-center gap-1.5">
                        {entry.isPinned ? (
                          <Pin
                            {...ICON_PROPS_SMALL}
                            size={14}
                            className="shrink-0 text-accent"
                            aria-label="Pinned"
                          />
                        ) : null}
                        <span className="truncate text-headline text-label">{entry.title}</span>
                      </span>
                      <span className="flex gap-2 text-footnote">
                        <span className="shrink-0 text-label tabular-nums">
                          {formatDate(entry.entryDate, "short")}
                        </span>
                        <span className="truncate text-label-secondary">
                          {entry.excerpt || "No additional text"}
                        </span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        ))
      )}
    </div>
  );
}
