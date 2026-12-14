"use client";

import Link from "next/link";
import { cn } from "@/lib/cn";
import { ActivePath } from "@/components/shell/ActivePath";
import { TAB_BAR_ITEMS, isActivePath } from "@/components/shell/nav";

/** Translucent iOS tab bar under 768px, padded for the home indicator. */
export function TabBar(): React.ReactElement {
  return (
    <nav
      aria-label="Tabs"
      className="fixed inset-x-0 bottom-0 z-30 material pb-safe hairline-t md:hidden"
    >
      <ul className="mx-auto flex h-tabbar max-w-lg items-stretch justify-around px-2">
        <ActivePath
          render={(pathname) =>
            TAB_BAR_ITEMS.map((item) => {
              const isActive = isActivePath(pathname, item.href);
              const Icon = item.icon;
              return (
                <li key={item.href} className="flex flex-1">
                  <Link
                    href={item.href}
                    aria-current={isActive ? "page" : undefined}
                    className={cn(
                      "flex flex-1 press flex-col items-center justify-center gap-0.5 text-[10px] leading-3 font-medium",
                      isActive ? "text-accent-text" : "text-label-secondary",
                    )}
                  >
                    <Icon size={24} strokeWidth={1.5} absoluteStrokeWidth aria-hidden />
                    {item.label}
                  </Link>
                </li>
              );
            })
          }
        />
      </ul>
    </nav>
  );
}
