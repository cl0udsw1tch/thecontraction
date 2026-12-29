import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { MathMarkdown } from "@/components/math/markdown";
import { PaperReader } from "@/components/papers/paper-reader";
import { TagLink } from "@/components/papers/tag-link";
import { Badge } from "@thecontraction/ui-components/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@thecontraction/ui-components/card";
import { Skeleton } from "@thecontraction/ui-components/skeleton";
import { paperCategoryListSchema, paperSchema, type Paper } from "@/lib/api/schemas";
import { BackendError, backendFetch } from "@/lib/backend";
import { linkKindLabel, paperByline, readerSources } from "@/lib/papers";

function summaryBasisNote(paper: Paper): string | null {
  const work = paper.kind === "book" ? "book" : "paper";
  if (paper.summary_basis === "paper") return `Checked against the ${work}'s text.`;
  if (paper.summary_basis === "secondary") {
    return `Written from the literature: the ${work}'s text wasn't available to check against.`;
  }
  return null;
}

export default function PaperPage({ params }: PageProps<"/papers/[id]">) {
  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-8 px-6 py-10">
      <Link href="/papers" className="self-start text-xs text-fg-subtle transition-colors hover:text-fg">
        ← Library
      </Link>
      <Suspense fallback={<Skeleton className="h-[36rem]" />}>
        <PaperDetail params={params} />
      </Suspense>
    </div>
  );
}

async function PaperDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [paper, categories] = await Promise.all([
    backendFetch(`/papers/${encodeURIComponent(id)}`, paperSchema).catch((error: unknown) => {
      // A malformed id is a 422 from the backend; either way there's no such paper.
      if (error instanceof BackendError && (error.status === 404 || error.status === 422)) notFound();
      throw error;
    }),
    backendFetch("/papers/categories", paperCategoryListSchema),
  ]);
  const category = categories.find((c) => c.key === paper.category);
  const sources = readerSources(paper);

  return (
    <>
      <PageHeader
        title={paper.title}
        description={paperByline(paper)}
        eyebrow={
          <div className="flex flex-wrap gap-1.5">
            {paper.kind === "book" && <Badge>Book</Badge>}
            {category && <Badge className="normal-case">{category.name}</Badge>}
            {paper.start_here && <Badge variant="accent">Start here</Badge>}
            {paper.archived && <Badge variant="accent">Archived</Badge>}
            {!paper.free && !paper.archived && <Badge variant="warning">Paywalled</Badge>}
          </div>
        }
      />
      <div className="-mt-4 flex flex-col gap-3">
        {paper.covers && <p className="text-sm text-fg-muted">For: {paper.covers}</p>}
        {paper.tags.length > 0 && (
          <ul aria-label="Tags" className="flex flex-wrap gap-1.5">
            {paper.tags.map((tag) => (
              <li key={tag}>
                <TagLink tag={tag} kind={paper.kind} />
              </li>
            ))}
          </ul>
        )}
      </div>
      {paper.summary && <Summary paper={paper} summary={paper.summary} />}
      {sources.length > 0 && <PaperReader title={paper.title} sources={sources} />}
      <Card>
        <CardHeader>
          <CardTitle>Links</CardTitle>
          {sources.length === 0 && paper.fallback && <p className="text-sm text-fg-muted">{paper.fallback}</p>}
        </CardHeader>
        <CardContent>
          <ul className="flex flex-col divide-y divide-border/60">
            {paper.links.map((link) => (
              <li key={link.url} className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 py-2.5">
                <div className="flex min-w-0 flex-col gap-0.5">
                  <span className="text-sm text-fg">{linkKindLabel(link.kind)}</span>
                  {link.kind === "course_copy" && (
                    <span className="text-xs text-fg-subtle">A teaching copy on a course page, not an official release.</span>
                  )}
                  {link.note && <span className="text-xs text-fg-subtle">{link.note}</span>}
                </div>
                <a
                  href={link.url}
                  target="_blank"
                  rel="noreferrer"
                  className="max-w-full truncate font-mono text-xs text-fg-muted transition-colors hover:text-fg"
                >
                  {new URL(link.url).host} ↗
                </a>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </>
  );
}

function Summary({ paper, summary }: { paper: Paper; summary: string }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Summary</CardTitle>
        {summaryBasisNote(paper) && <CardDescription className="text-xs">{summaryBasisNote(paper)}</CardDescription>}
      </CardHeader>
      <CardContent className="max-w-3xl">
        <MathMarkdown>{summary}</MathMarkdown>
      </CardContent>
    </Card>
  );
}
