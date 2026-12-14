import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

type TagProps = {
  children: ReactNode;
  tone?: "neutral" | "accent";
  className?: string;
};

/** Small rounded-rectangle label. Never rounded-full (CLAUDE.md reserves that for avatars and dots). */
export function Tag({ children, tone = "neutral", className }: TagProps): React.ReactElement {
  return (
    <span
      className={cn(
        "inline-flex h-6 items-center rounded-md px-2 text-caption font-medium",
        tone === "accent" ? "bg-accent-tint text-accent-text" : "bg-fill text-label-secondary",
        className,
      )}
    >
      {children}
    </span>
  );
}

/** Small status dot. Paired with text so colour never carries meaning alone. */
export function StatusDot({ isActive }: { isActive: boolean }): React.ReactElement {
  return (
    <span
      aria-hidden
      className={cn(
        "inline-block size-2 rounded-full",
        isActive ? "bg-accent" : "bg-label-tertiary",
      )}
    />
  );
}
