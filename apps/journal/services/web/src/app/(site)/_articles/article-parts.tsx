import type { ArticleListing } from "@thecontraction/journal-contracts";
import { FitEquations, FormattedText, Maths } from "@thecontraction/paper-reader";
import { cn } from "@thecontraction/ui-components/cn";
import { Meta, Tag } from "@/components/meta";
import { dayOf } from "@/lib/dates";

/** How the article begins, or its summary, in three lines. */
export function Summary({ article, className }: { article: ArticleListing; className?: string }) {
  return (
    <div className={cn("text-fg-muted [&>p]:line-clamp-3 [&>p]:text-pretty", className)}>
      <FormattedText paragraphs={[article.summary]} />
    </div>
  );
}

export function ArticleMeta({ article }: { article: ArticleListing }) {
  return (
    <Meta className="mt-3">
      <span>{dayOf(article.publishedAt)}</span>
      {article.tags.map((tag) => (
        <Tag key={tag}>{tag}</Tag>
      ))}
    </Meta>
  );
}

/** Its formula or picture. `className` sets the size and side of the formula. */
export function Cover({ article: { cover }, className }: { article: ArticleListing; className?: string }) {
  if (cover === null) return null;
  // eslint-disable-next-line @next/next/no-img-element -- the API serves it, at the size it was added
  if (cover.type === "image") return <img src={`/api${cover.url}`} alt="" className="w-full rounded-md" />;
  return (
    <FitEquations className={cn("cover", className)}>
      <Maths tex={cover.tex} display />
    </FitEquations>
  );
}
