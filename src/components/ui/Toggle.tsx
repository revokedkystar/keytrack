import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

type ToggleProps = Omit<ComponentProps<"input">, "type"> & { label: string };

/** iOS switch drawn over a native checkbox (role="switch"), so keyboard and forms behave natively. */
export function Toggle({ label, className, id, ...props }: ToggleProps): React.ReactElement {
  return (
    <label
      htmlFor={id}
      className={cn("flex min-h-11 cursor-pointer items-center justify-between gap-4", className)}
    >
      <span className="text-body text-label">{label}</span>
      <span className="relative inline-flex h-[31px] w-[51px] shrink-0">
        <input id={id} type="checkbox" role="switch" className="peer sr-only" {...props} />
        <span
          aria-hidden
          className="absolute inset-0 rounded-full bg-fill-strong transition-colors duration-base peer-checked:bg-accent peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent"
        />
        <span
          aria-hidden
          className="absolute top-0.5 left-0.5 size-[27px] rounded-full bg-on-accent shadow-floating transition-transform duration-base peer-checked:translate-x-5"
        />
      </span>
    </label>
  );
}
