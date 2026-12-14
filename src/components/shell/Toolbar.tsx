"use client";

import { Ellipsis, Search } from "lucide-react";
import { useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { SearchField } from "@/components/shell/SearchField";
import { OVERFLOW_ITEMS } from "@/components/shell/nav";
import { useShell } from "@/components/shell/ShellContext";
import { ThemeToggle } from "@/components/shell/ThemeToggle";
import { Button } from "@/components/ui/Button";
import { GroupedList, ListRow } from "@/components/ui/GroupedList";
import { ICON_PROPS } from "@/components/ui/icon";
import { Modal } from "@/components/ui/Modal";

/**
 * Slim translucent toolbar. Shows the compact title once the large title scrolls away. On mobile
 * the search and settings live in sheets because there is no sidebar.
 */
export function Toolbar({ footer }: { footer: ReactNode }): React.ReactElement {
  const { compactTitle } = useShell();
  const [sheet, setSheet] = useState<"search" | "more" | null>(null);

  return (
    <>
      <div className="sticky top-0 z-20 material pt-safe hairline-b">
        <div className="mx-auto flex h-toolbar max-w-content items-center gap-3 px-safe">
          <p
            aria-hidden={!compactTitle}
            className={cn(
              "min-w-0 flex-1 truncate text-headline text-label transition-opacity duration-base",
              "max-md:pl-24 max-md:text-center",
              compactTitle ? "opacity-100" : "opacity-0",
            )}
          >
            {compactTitle}
          </p>
          <div className="hidden md:block">
            <SearchField layout="popover" />
          </div>
          <div className="flex items-center gap-1 md:hidden">
            <Button
              variant="plain"
              size="icon"
              aria-label="Search"
              onClick={() => setSheet("search")}
            >
              <Search {...ICON_PROPS} aria-hidden />
            </Button>
            <Button variant="plain" size="icon" aria-label="More" onClick={() => setSheet("more")}>
              <Ellipsis {...ICON_PROPS} aria-hidden />
            </Button>
          </div>
        </div>
      </div>

      <Modal isOpen={sheet === "search"} onClose={() => setSheet(null)} title="Search">
        {sheet === "search" ? (
          <SearchField layout="list" autoFocus onNavigate={() => setSheet(null)} />
        ) : null}
      </Modal>

      <Modal isOpen={sheet === "more"} onClose={() => setSheet(null)} title="More">
        <div className="flex flex-col gap-6">
          <section className="flex flex-col gap-2">
            <h3 className="text-footnote font-medium text-label-secondary">Appearance</h3>
            <ThemeToggle />
          </section>
          <GroupedList header="More sections">
            {OVERFLOW_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <ListRow
                  key={item.href}
                  href={item.href}
                  leading={<Icon {...ICON_PROPS} aria-hidden />}
                  title={item.label}
                  onNavigate={() => setSheet(null)}
                />
              );
            })}
          </GroupedList>
          <div>{footer}</div>
        </div>
      </Modal>
    </>
  );
}
