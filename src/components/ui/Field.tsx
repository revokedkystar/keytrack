import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";

const CONTROL_CLASSES =
  "w-full rounded-control bg-fill px-3 text-body text-label placeholder:text-label-tertiary outline-none transition-[box-shadow] focus-visible:outline-2 focus-visible:outline-offset-0 aria-invalid:shadow-[inset_0_0_0_1px_var(--accent)]";

type FieldProps = {
  label: string;
  htmlFor: string;
  error?: string;
  hint?: string;
  children: ReactNode;
  className?: string;
};

/** Label, control, then either the error or the hint. Errors are announced via aria-describedby. */
export function Field({
  label,
  htmlFor,
  error,
  hint,
  children,
  className,
}: FieldProps): React.ReactElement {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={htmlFor} className="text-footnote font-medium text-label-secondary">
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${htmlFor}-error`} className="text-footnote text-accent-text" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p id={`${htmlFor}-hint`} className="text-footnote text-label-secondary">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function describedBy(id: string, error?: string, hint?: string): string | undefined {
  if (error) return `${id}-error`;
  if (hint) return `${id}-hint`;
  return undefined;
}

export function Input({ className, ...props }: ComponentProps<"input">): React.ReactElement {
  return <input className={cn(CONTROL_CLASSES, "h-control tabular-nums", className)} {...props} />;
}

export function Textarea({ className, ...props }: ComponentProps<"textarea">): React.ReactElement {
  return (
    <textarea className={cn(CONTROL_CLASSES, "min-h-28 resize-y py-2.5", className)} {...props} />
  );
}

export function Select({
  className,
  children,
  ...props
}: ComponentProps<"select">): React.ReactElement {
  return (
    <select className={cn(CONTROL_CLASSES, "h-control appearance-none pr-8", className)} {...props}>
      {children}
    </select>
  );
}
