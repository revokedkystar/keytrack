"use client";

import { useId } from "react";
import { cn } from "@/lib/cn";
import { SEGMENT_ITEM, SEGMENT_SELECTED, SEGMENT_TRACK } from "@/components/ui/segment-styles";

export type SegmentOption<T extends string> = { value: T; label: string };

type SegmentedControlProps<T extends string> = {
  label: string;
  options: ReadonlyArray<SegmentOption<T>>;
  value: T;
  onChange: (value: T) => void;
  className?: string;
};

/**
 * iOS segmented control built on native radio inputs, so arrow keys and screen readers work
 * without extra code. For URL-driven switching use SegmentedNav instead.
 */
export function SegmentedControl<T extends string>({
  label,
  options,
  value,
  onChange,
  className,
}: SegmentedControlProps<T>): React.ReactElement {
  const name = useId();
  return (
    <fieldset className={cn(SEGMENT_TRACK, className)}>
      <legend className="sr-only">{label}</legend>
      {options.map((option) => {
        const isSelected = option.value === value;
        return (
          <label
            key={option.value}
            className={cn(
              SEGMENT_ITEM,
              "cursor-pointer has-focus-visible:outline-2 has-focus-visible:outline-accent",
              isSelected && SEGMENT_SELECTED,
            )}
          >
            <input
              type="radio"
              className="sr-only"
              name={name}
              value={option.value}
              checked={isSelected}
              onChange={() => onChange(option.value)}
            />
            {option.label}
          </label>
        );
      })}
    </fieldset>
  );
}
