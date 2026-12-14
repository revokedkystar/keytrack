"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

type DiaryPanesProps = { header: ReactNode; list: ReactNode; children: ReactNode };

/**
 * Notes layout: list beside editor from 768px. On phones it is push navigation, so /diary shows
 * the list and /diary/[id] shows only the editor (with its own back button).
 */
export function DiaryPanes({ header, list, children }: DiaryPanesProps): React.ReactElement {
  const pathname = usePathname();
  const isEntryRoute = pathname !== "/diary";
  return (
    <>
      <div className={cn(isEntryRoute && "max-md:hidden")}>{header}</div>
      <div className="grid gap-6 max-md:pt-4 md:grid-cols-[minmax(260px,320px)_minmax(0,1fr)]">
        <div
          className={cn(
            "md:sticky md:top-[calc(var(--toolbar-height)+16px)] md:self-start",
            isEntryRoute && "max-md:hidden",
          )}
        >
          {list}
        </div>
        <div className={cn(!isEntryRoute && "max-md:hidden")}>{children}</div>
      </div>
    </>
  );
}
