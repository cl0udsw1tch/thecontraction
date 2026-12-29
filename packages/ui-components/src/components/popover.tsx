"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "../lib/cn";
import { buttonVariants } from "./button";

type PopoverProps = {
  /** What the button is for, for screen readers. */
  label: string;
  /** What the button shows. */
  trigger: React.ReactNode;
  /** `close` is for controls that finish what the popover was opened for. */
  children: (close: () => void) => React.ReactNode;
  /** For the panel, which opens under the button and is aligned with its right side. */
  className?: string;
};

/** A button that opens a small panel. Escape, a press elsewhere and moving the focus out of it close the panel. */
export function Popover({ label, trigger, children, className }: PopoverProps) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPress = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPress);
    return () => document.removeEventListener("pointerdown", onPress);
  }, [open]);

  return (
    <div
      ref={root}
      className="relative"
      onKeyDown={(event) => {
        if (event.key !== "Escape" || !open) return;
        event.stopPropagation();
        setOpen(false);
        button.current?.focus();
      }}
      onBlur={(event) => {
        if (event.relatedTarget && !root.current?.contains(event.relatedTarget)) setOpen(false);
      }}
    >
      <button ref={button} type="button" aria-label={label} aria-expanded={open} onClick={() => setOpen(!open)} className={buttonVariants({ variant: "ghost", size: "icon" })}>
        {trigger}
      </button>
      {open && (
        <div className={cn("absolute top-full right-0 z-20 mt-1 flex w-64 flex-col gap-3 rounded-lg border border-border-strong bg-surface-2 p-3.5 shadow-xl shadow-black/50", className)}>
          {children(() => setOpen(false))}
        </div>
      )}
    </div>
  );
}
