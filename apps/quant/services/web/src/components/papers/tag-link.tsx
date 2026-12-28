import Link from "next/link";
import { cn } from "@/lib/cn";
import { tagHref, type PaperKind } from "@/lib/papers";

type TagLinkProps = {
  tag: string;
  kind?: PaperKind;
  count?: number;
  active?: boolean;
  href?: string;
  className?: string;
};

/** A tag that filters the library by it. */
export function TagLink({ tag, kind, count, active = false, href = tagHref(tag, kind), className }: TagLinkProps) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "inline-flex items-center gap-1 rounded-sm border px-1.5 py-0.5 font-mono text-[11px] transition-colors",
        active
          ? "border-accent/40 bg-accent/10 text-accent"
          : "border-border text-fg-subtle hover:border-border-strong hover:text-fg",
        className,
      )}
    >
      {tag}
      {count !== undefined && <span className="text-fg-subtle/70">{count}</span>}
    </Link>
  );
}
