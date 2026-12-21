"use client";

import {
  ChartLine,
  Folder,
  ClipboardCheck,
  GraduationCap,
  Image as ImageIcon,
  NotebookPen,
  Search,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useRef, useState, useTransition } from "react";
import { searchAll } from "@/actions/search.actions";
import { cn } from "@/lib/cn";
import type { SearchResult, SearchResultKind } from "@/lib/db/queries/search";
import { ICON_PROPS_SMALL } from "@/components/ui/icon";

const KIND_ICONS: Record<SearchResultKind, typeof Search> = {
  progress: ChartLine,
  college: GraduationCap,
  evidence: ClipboardCheck,
  photo: ImageIcon,
  diary: NotebookPen,
  project: Folder,
};

const DEBOUNCE_MS = 250;

type SearchFieldProps = {
  /** Inline popover for the desktop toolbar; full list for the mobile search sheet. */
  layout: "popover" | "list";
  onNavigate?: () => void;
  autoFocus?: boolean;
};

export function SearchField({
  layout,
  onNavigate,
  autoFocus,
}: SearchFieldProps): React.ReactElement {
  const router = useRouter();
  const inputId = useId();
  const listId = useId();
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  function runSearch(value: string): void {
    clearTimeout(timer.current);
    if (value.trim().length < 2) {
      setResults([]);
      setMessage(null);
      return;
    }
    timer.current = setTimeout(() => {
      startTransition(async () => {
        const result = await searchAll({ q: value });
        if (result.ok) {
          setResults(result.data);
          setMessage(result.data.length === 0 ? "No matches. Try a different word." : null);
        } else {
          setResults([]);
          setMessage(result.error);
        }
        setActiveIndex(-1);
      });
    }, DEBOUNCE_MS);
  }

  function go(result: SearchResult): void {
    setIsOpen(false);
    setQuery("");
    setResults([]);
    onNavigate?.();
    router.push(result.href);
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>): void {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((index) => Math.min(results.length - 1, index + 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((index) => Math.max(-1, index - 1));
    } else if (event.key === "Enter") {
      const target = results[activeIndex] ?? results[0];
      if (target) go(target);
    } else if (event.key === "Escape") {
      setIsOpen(false);
    }
  }

  const showResults = (layout === "list" || isOpen) && query.trim().length >= 2;

  return (
    <div className={cn("relative", layout === "popover" ? "w-64" : "w-full")}>
      <label htmlFor={inputId} className="sr-only">
        Search keytrack
      </label>
      <Search
        {...ICON_PROPS_SMALL}
        aria-hidden
        className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-label-secondary"
      />
      <input
        id={inputId}
        type="search"
        role="combobox"
        aria-expanded={showResults}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={activeIndex >= 0 ? `${listId}-${activeIndex}` : undefined}
        autoComplete="off"
        autoFocus={autoFocus}
        placeholder="Search"
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
          setIsOpen(true);
          runSearch(event.target.value);
        }}
        onFocus={() => setIsOpen(true)}
        onBlur={() => setTimeout(() => setIsOpen(false), 150)}
        onKeyDown={handleKeyDown}
        className={cn(
          "w-full rounded-control bg-fill pr-3 pl-8 text-subheadline text-label placeholder:text-label-secondary",
          layout === "popover" ? "h-8" : "h-11",
        )}
      />
      {showResults ? (
        <div
          className={cn(
            layout === "popover" &&
              "absolute top-full right-0 z-40 mt-2 w-80 rounded-card material-thick p-1.5 shadow-floating",
            layout === "list" && "mt-3",
          )}
        >
          {message || isPending ? (
            <p className="px-2.5 py-2 text-footnote text-label-secondary" role="status">
              {isPending ? "Searching" : message}
            </p>
          ) : null}
          <ul id={listId} role="listbox" aria-label="Search results" className="flex flex-col">
            {results.map((result, index) => {
              const Icon = KIND_ICONS[result.kind];
              return (
                <li
                  key={`${result.kind}-${result.id}`}
                  id={`${listId}-${index}`}
                  role="option"
                  aria-selected={index === activeIndex}
                >
                  <Link
                    href={result.href}
                    onClick={(event) => {
                      event.preventDefault();
                      go(result);
                    }}
                    className={cn(
                      "flex min-h-11 items-center gap-2.5 rounded-lg px-2.5 py-1.5 hover:bg-fill",
                      index === activeIndex && "bg-fill",
                    )}
                  >
                    <Icon
                      {...ICON_PROPS_SMALL}
                      aria-hidden
                      className="shrink-0 text-label-secondary"
                    />
                    <span className="flex min-w-0 flex-col">
                      <span className="truncate text-subheadline text-label">{result.title}</span>
                      <span className="truncate text-caption text-label-secondary capitalize">
                        {result.kind} · {result.detail}
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
