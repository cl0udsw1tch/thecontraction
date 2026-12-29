import { cn } from "@thecontraction/ui-components/cn";

/** The date, tags and the like under a title. */
export function Meta({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-sm text-fg-muted", className)}>{children}</div>;
}
export function Tag({ children }: { children: React.ReactNode }) {
  return <span className="rounded-full bg-surface-3 px-2.5 py-px text-[13px]">{children}</span>;
}
