"use client";

import { cn } from "../lib/cn";

type Option<T extends string> = { value: T; label: React.ReactNode; title?: string };

type SegmentedControlProps<T extends string> = {
  options: readonly Option<T>[];
  /** None of the options when the value matches none (e.g. a custom range). */
  value: T | null;
  onChange: (value: T) => void;
  "aria-label": string;
  size?: "sm" | "md";
  className?: string;
};

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  size = "md",
  className,
  ...props
}: SegmentedControlProps<T>) {
  return (
    <div
      role="radiogroup"
      aria-label={props["aria-label"]}
      className={cn("inline-flex rounded-md border border-border bg-surface p-0.5", className)}
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={selected}
            title={option.title}
            onClick={() => onChange(option.value)}
            className={cn(
              "cursor-pointer rounded-[5px] font-mono font-medium whitespace-nowrap transition-colors",
              size === "sm" ? "h-6 px-2 text-[11px]" : "h-7 px-2.5 text-xs",
              selected ? "bg-surface-3 text-fg" : "text-fg-subtle hover:text-fg",
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
