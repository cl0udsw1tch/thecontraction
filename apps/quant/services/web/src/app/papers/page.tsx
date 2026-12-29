import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { PaperCard } from "@/components/papers/paper-card";
import { TagLink } from "@/components/papers/tag-link";
import { Card, CardContent } from "@thecontraction/ui-components/card";
import { Skeleton } from "@thecontraction/ui-components/skeleton";
import { paperCategoryListSchema, paperListSchema } from "@/lib/api/schemas";
import { backendFetch } from "@/lib/backend";
import { cn } from "@/lib/cn";
import {
  KIND_LABELS,
  groupByCategory,
  kindParamSchema,
  libraryHref,
  tagCounts,
  tagParamSchema,
  type PaperKind,
} from "@/lib/papers";

export const metadata: Metadata = { title: "Papers" };

export default function PapersPage({ searchParams }: PageProps<"/papers">) {
  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-8 px-6 py-12">
      <PageHeader
        title="Papers"
        description="The reading behind the research: papers, and the books that support them, by topic. Open one for its summary and the text itself; filter by tag to follow a thread across topics."
      />
      <Suspense fallback={<ListSkeleton />}>
        <PaperLibrary searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function PaperLibrary({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [params, library, categories] = await Promise.all([
    searchParams,
    backendFetch("/papers", paperListSchema),
    backendFetch("/papers/categories", paperCategoryListSchema),
  ]);
  const kind = kindParamSchema.parse(params.kind);
  const tag = tagParamSchema.parse(params.tag);

  if (library.length === 0) {
    return (
      <Card>
        <CardContent className="text-sm text-fg-muted">
          No papers yet. Import the library with{" "}
          <code className="font-mono text-xs text-fg">uv run quant-import-papers ../../papers --archive</code>{" "}
          from <code className="font-mono text-xs text-fg">services/api</code>.
        </CardContent>
      </Card>
    );
  }

  const papers = library.filter((paper) => paper.kind === kind);
  const shown = tag ? papers.filter((paper) => paper.tags.includes(tag)) : papers;
  // Tags that link papers are the useful filters; single-use ones fold away.
  const counts = tagCounts(papers);
  const shared = counts.filter(([, count]) => count > 1);
  const single = counts.filter(([, count]) => count === 1);

  return (
    <div className="flex flex-col gap-10">
      <KindTabs kind={kind} counts={{ paper: countOf(library, "paper"), book: countOf(library, "book") }} />
      <nav aria-label="Tags" className="flex flex-col gap-2">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="font-mono text-xs tracking-wider text-fg-subtle uppercase">Tags</h2>
          {tag && (
            <Link href={libraryHref(kind)} className="text-xs text-fg-muted transition-colors hover:text-fg">
              Clear filter · showing {shown.length} of {papers.length}
            </Link>
          )}
        </div>
        <TagList tags={shared} kind={kind} selected={tag} />
        {single.length > 0 && (
          <details open={single.some(([name]) => name === tag)} className="group">
            <summary className="cursor-pointer list-none text-xs text-fg-subtle transition-colors hover:text-fg">
              <span className="group-open:hidden">+ {single.length} more tags, each on one item</span>
              <span className="hidden group-open:inline">− Fewer tags</span>
            </summary>
            <TagList tags={single} kind={kind} selected={tag} className="mt-2" />
          </details>
        )}
      </nav>
      {groupByCategory(shown, categories).map((section) => (
        <section key={section.key} aria-labelledby={`category-${section.key}`} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <h2 id={`category-${section.key}`} className="text-sm font-medium text-fg">
              {section.name} <span className="font-mono text-xs text-fg-subtle">· {section.papers.length}</span>
            </h2>
            {section.description && <p className="text-xs text-pretty text-fg-subtle">{section.description}</p>}
          </div>
          <ul className="grid gap-4 md:grid-cols-2">
            {section.papers.map((paper) => (
              <li key={paper.id}>
                <PaperCard paper={paper} />
              </li>
            ))}
          </ul>
        </section>
      ))}
      {tag && shown.length === 0 && (
        <p className="text-sm text-fg-muted">
          No {KIND_LABELS[kind].toLowerCase()} are tagged {tag}.
        </p>
      )}
    </div>
  );
}

function countOf(library: { kind: PaperKind }[], kind: PaperKind): number {
  return library.filter((paper) => paper.kind === kind).length;
}

/** Papers and books as tabs; switching drops the tag filter, since tags differ between them. */
function KindTabs({ kind, counts }: { kind: PaperKind; counts: Record<PaperKind, number> }) {
  return (
    <nav aria-label="Kind" className="inline-flex self-start rounded-md border border-border bg-surface p-0.5">
      {(Object.keys(KIND_LABELS) as PaperKind[]).map((option) => (
        <Link
          key={option}
          href={libraryHref(option)}
          aria-current={option === kind ? "page" : undefined}
          className={cn(
            "rounded-[5px] px-3 py-1 text-sm transition-colors",
            option === kind ? "bg-surface-2 text-fg" : "text-fg-muted hover:text-fg",
          )}
        >
          {KIND_LABELS[option]} <span className="font-mono text-xs text-fg-subtle">{counts[option]}</span>
        </Link>
      ))}
    </nav>
  );
}

function TagList({
  tags,
  kind,
  selected,
  className,
}: {
  tags: [string, number][];
  kind: PaperKind;
  selected?: string;
  className?: string;
}) {
  return (
    <ul className={cn("flex flex-wrap gap-1.5", className)}>
      {tags.map(([name, count]) => (
        // The selected tag links back to the unfiltered list.
        <li key={name}>
          <TagLink
            tag={name}
            kind={kind}
            count={count}
            active={name === selected}
            href={name === selected ? libraryHref(kind) : undefined}
          />
        </li>
      ))}
    </ul>
  );
}

function ListSkeleton() {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Skeleton className="h-48" />
      <Skeleton className="h-48" />
    </div>
  );
}
