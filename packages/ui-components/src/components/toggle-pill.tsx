"use client";

import { cn } from "../lib/cn";

type TogglePillProps = Omit<React.ComponentProps<"button">, "onChange" | "value"> & {
  pressed: boolean;
  onPressedChange: (pressed: boolean) => void;
};

/** A pill that is on or off. Put several in an element with `role="group"` to select any number of them. */
export function TogglePill({ pressed, onPressedChange, className, ...props }: TogglePillProps) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={() => onPressedChange(!pressed)}
      className={cn(
        "h-9 max-w-full cursor-pointer truncate rounded-full border px-4 text-sm transition-colors disabled:cursor-default disabled:opacity-40",
        pressed ? "border-accent bg-accent font-medium text-accent-fg" : "border-border bg-surface text-fg-muted enabled:hover:border-border-strong enabled:hover:text-fg",
        className,
      )}
      {...props}
    />
  );
}
