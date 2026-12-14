import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";

export type ButtonVariant = "filled" | "tinted" | "gray" | "plain" | "destructive";
export type ButtonSize = "regular" | "small" | "icon";

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  filled: "bg-accent-fill text-on-accent hover:opacity-90",
  tinted: "bg-accent-tint text-accent-text hover:bg-fill-strong",
  gray: "bg-fill text-label hover:bg-fill-strong",
  plain: "bg-transparent text-accent-text hover:bg-fill",
  destructive: "bg-fill text-accent-text hover:bg-accent-tint",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  regular: "h-control px-4 text-body",
  small: "h-8 px-3 text-subheadline",
  icon: "size-control text-body",
};

/** Rounded rectangle, never a pill (CLAUDE.md). Shared by Button and ButtonLink. */
export function buttonClasses(
  variant: ButtonVariant = "gray",
  size: ButtonSize = "regular",
): string {
  return cn(
    "press inline-flex shrink-0 select-none items-center justify-center gap-2 rounded-control font-semibold whitespace-nowrap",
    "disabled:pointer-events-none disabled:opacity-40 aria-disabled:pointer-events-none aria-disabled:opacity-40",
    VARIANT_CLASSES[variant],
    SIZE_CLASSES[size],
  );
}

type ButtonProps = ComponentProps<"button"> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: ReactNode;
};

export function Button({
  variant = "gray",
  size = "regular",
  icon,
  className,
  children,
  type = "button",
  ...props
}: ButtonProps): React.ReactElement {
  return (
    <button type={type} className={cn(buttonClasses(variant, size), className)} {...props}>
      {icon}
      {children}
    </button>
  );
}

type ButtonLinkProps = ComponentProps<typeof Link> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: ReactNode;
};

export function ButtonLink({
  variant = "gray",
  size = "regular",
  icon,
  className,
  children,
  ...props
}: ButtonLinkProps): React.ReactElement {
  return (
    <Link className={cn(buttonClasses(variant, size), className)} {...props}>
      {icon}
      {children}
    </Link>
  );
}
