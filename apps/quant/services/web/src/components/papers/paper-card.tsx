import Link from "next/link";
import { Badge } from "@thecontraction/ui-components/badge";
import { Card, CardDescription, CardFooter, CardHeader, CardTitle } from "@thecontraction/ui-components/card";
import type { Paper } from "@/lib/api/schemas";
import { linkKindLabel, paperByline, readerSources } from "@/lib/papers";
import { TagLink } from "./tag-link";

// The title link is stretched over the whole card (after:inset-0) so the card is one
// click target, while the tag links above it (relative z-10) stay separately clickable;
// nesting the tags inside a card-wide <a> would be invalid HTML.
const STRETCHED = "after:absolute after:inset-0 after:rounded-lg focus-visible:outline-none";

/** Opens the paper page (summary and reader) when the paper has a summary or a framable PDF, otherwise its first link. */
export function PaperCard({ paper }: { paper: Paper }) {
  const internal = paper.summary !== null || readerSources(paper).length > 0;
  const external = paper.links[0]?.url;

  const title = internal ? (
    <Link href={`/papers/${paper.id}`} className={STRETCHED}>
      {paper.title}
    </Link>
  ) : external ? (
    <a href={external} target="_blank" rel="noreferrer" className={STRETCHED}>
      {paper.title}
    </a>
  ) : (
    paper.title
  );

  return (
    <Card className="relative flex h-full flex-col transition-colors hover:border-border-strong hover:bg-surface-2/50 has-[a:focus-visible]:border-accent/60">
      <CardHeader className="flex-1 pb-5">
        <div className="flex items-start justify-between gap-3">
          <CardTitle className="text-base text-pretty">{title}</CardTitle>
          <div className="flex shrink-0 gap-1.5">
            {paper.start_here && <Badge variant="accent">Start here</Badge>}
            {!paper.free && !paper.archived && <Badge variant="warning">Paywalled</Badge>}
          </div>
        </div>
        <p className="text-xs text-fg-subtle">{paperByline(paper)}</p>
        {paper.covers && <CardDescription className="mt-2 text-pretty">{paper.covers}</CardDescription>}
        {!internal && paper.fallback && <p className="mt-2 text-xs text-pretty text-fg-subtle">{paper.fallback}</p>}
        {paper.tags.length > 0 && (
          <ul className="relative z-10 mt-3 flex flex-wrap gap-1.5">
            {paper.tags.map((tag) => (
              <li key={tag}>
                <TagLink tag={tag} kind={paper.kind} />
              </li>
            ))}
          </ul>
        )}
      </CardHeader>
      <CardFooter className="justify-between gap-4 font-mono text-xs text-fg-subtle">
        <span className="truncate">
          {[paper.summary && "Summary", paper.archived && "Archived", ...paper.links.map((link) => linkKindLabel(link.kind))]
            .filter(Boolean)
            .join(" · ")}
        </span>
        <span aria-hidden className="shrink-0 text-fg-muted">
          {internal ? "Read →" : external ? "Open ↗" : ""}
        </span>
      </CardFooter>
    </Card>
  );
}
