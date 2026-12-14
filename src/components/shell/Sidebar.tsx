"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { ActivePath } from "@/components/shell/ActivePath";
import { AppGlyph } from "@/components/shell/AppGlyph";
import { NAV_ITEMS, isActivePath } from "@/components/shell/nav";
import { ICON_PROPS } from "@/components/ui/icon";

const ROW =
  "press flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-subheadline font-medium transition-colors";

/** Translucent macOS-style sidebar, shown from 768px. The selected row is a soft tinted rectangle. */
export function Sidebar({ footer }: { footer: ReactNode }): React.ReactElement {
  return (
    <aside
      aria-label="Sidebar"
      className="fixed inset-y-0 left-0 z-30 hidden w-sidebar flex-col material pt-safe hairline-r md:flex"
    >
      <div className="flex h-toolbar items-center gap-2.5 px-5">
        <AppGlyph />
        <span className="text-headline text-label">keytrack</span>
      </div>

      <nav aria-label="Main" className="flex flex-1 flex-col gap-5 overflow-y-auto px-3 py-2">
        <div className="flex flex-col gap-0.5">
          <p className="px-2.5 pb-1 text-caption font-semibold text-label-secondary">Library</p>
          <ActivePath
            render={(pathname) =>
              NAV_ITEMS.map((item) => {
                const isActive = isActivePath(pathname, item.href);
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={isActive ? "page" : undefined}
                    className={cn(
                      ROW,
                      isActive ? "bg-accent-tint text-label" : "text-label hover:bg-fill",
                    )}
                  >
                    <Icon
                      {...ICON_PROPS}
                      aria-hidden
                      className={isActive ? "text-accent" : "text-label-secondary"}
                    />
                    {item.label}
                  </Link>
                );
              })
            }
          />
        </div>
      </nav>

      <div className="flex flex-col gap-3 px-3 py-3 pb-safe hairline-t">{footer}</div>
    </aside>
  );
}
