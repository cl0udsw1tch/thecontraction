"use client";

import { cn } from "../lib/cn";
import { Button } from "./button";

type PagerProps = Omit<React.ComponentProps<"nav">, "children"> & {
  /** What is being stepped through, for the text in the middle: "Section" reads "Section 2 of 5". */
  noun?: string;
  /** Counted from 1. */
  page: number;
  pageCount: number;
  onPageChange: (page: number) => void;
};

/** Previous and Next, with the position between them. */
export function Pager({ noun = "Page", page, pageCount, onPageChange, className, ...props }: PagerProps) {
  return (
    <nav
      aria-label={`${noun} navigation`}
      className={cn("flex items-center justify-center gap-3 border-t border-border bg-surface px-4 py-2 text-sm text-fg", className)}
      {...props}
    >
      <Button variant="secondary" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
        Previous
      </Button>
      <span aria-live="polite" className="min-w-28 text-center tabular-nums">
        {noun} {page} of {pageCount}
      </span>
      <Button variant="secondary" disabled={page >= pageCount} onClick={() => onPageChange(page + 1)}>
        Next
      </Button>
    </nav>
  );
}
