"use client";

import { useEffect, useRef } from "react";
import { cn } from "../lib/cn";

type DialogProps = Omit<React.ComponentProps<"dialog">, "open"> & {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function Dialog({ open, onOpenChange, className, children, ...props }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);

  // showModal() (not the `open` attribute) is what gives us the top layer,
  // backdrop, focus trap and Esc handling, so sync the prop imperatively.
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={() => onOpenChange(false)}
      // The dialog element itself only receives the click when it lands on the
      // backdrop, since the panel below fills its whole box.
      onClick={(e) => e.target === e.currentTarget && onOpenChange(false)}
      className={cn(
        "m-auto w-full max-w-md rounded-lg border border-border bg-surface p-0 text-fg shadow-2xl shadow-black/50 backdrop:bg-black/60 backdrop:backdrop-blur-sm",
        "scale-98 opacity-0 transition-[opacity,scale,display,overlay] transition-discrete duration-150 open:scale-100 open:opacity-100 starting:open:scale-98 starting:open:opacity-0",
        className,
      )}
      {...props}
    >
      <div className="flex flex-col gap-4 p-5">{children}</div>
    </dialog>
  );
}

export function DialogHeader({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("flex flex-col gap-1", className)} {...props} />;
}

export function DialogTitle({ className, ...props }: React.ComponentProps<"h2">) {
  return <h2 className={cn("text-base font-medium text-fg", className)} {...props} />;
}

export function DialogDescription({ className, ...props }: React.ComponentProps<"p">) {
  return <p className={cn("text-sm text-fg-muted", className)} {...props} />;
}

export function DialogFooter({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("flex justify-end gap-2 pt-2", className)} {...props} />;
}
