"use client";

import { useEffect, useRef } from "react";
import { cn } from "../lib/cn";

type ToastProps = {
  children: React.ReactNode;
  onClose: () => void;
  /** Milliseconds until it closes by itself. */
  duration?: number;
  action?: { label: string; onClick: () => void };
  className?: string;
};

/** A short message at the bottom of the window. Give each message its own `key`, so the time starts again. */
export function Toast({ children, onClose, duration = 6000, action, className }: ToastProps) {
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });
  useEffect(() => {
    const timer = setTimeout(() => close.current(), duration);
    return () => clearTimeout(timer);
  }, [duration]);

  return (
    <div
      role="status"
      className={cn(
        "fixed bottom-6 left-1/2 z-50 flex max-w-[90%] -translate-x-1/2 items-center gap-3 rounded-lg bg-fg py-1.5 pr-2 pl-4 text-sm text-bg shadow-lg",
        className,
      )}
    >
      <span className="py-1">{children}</span>
      {action && (
        <button type="button" onClick={action.onClick} className="h-8 cursor-pointer rounded-md px-3 font-semibold hover:bg-bg/10">
          {action.label}
        </button>
      )}
    </div>
  );
}
