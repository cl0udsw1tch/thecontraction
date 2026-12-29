import { buttonVariants } from "@thecontraction/ui-components/button";
import type { Metadata } from "next";
import Link from "next/link";
import { PageTitle } from "@/components/page-title";
import { getSolutions, getWriting } from "@/lib/server-api";
import { WritingRow } from "./writing-row";

export const metadata: Metadata = { title: "Your writing" };

export default async function WritingPage() {
  const [articles, solutions] = await Promise.all([getWriting(), getSolutions()]);
  const drafts = articles.filter(({ isPublished }) => !isPublished);
  const published = articles.filter(({ isPublished }) => isPublished);
  const heading = "mt-5 mb-1.5 text-lg font-semibold";
  return (
    <main className="px-tool py-5">
      <PageTitle>Your writing</PageTitle>
      <div className="mt-4.5 flex flex-wrap gap-2.5">
        <Link href="/write/new" className={buttonVariants()}>
          New article
        </Link>
        <Link href="/write/solutions/new" className={buttonVariants({ variant: "secondary" })}>
          New solution
        </Link>
      </div>
      <h2 className={heading}>Drafts</h2>
      {drafts.map((article) => (
        <WritingRow key={article.id} article={article} />
      ))}
      {drafts.length === 0 && <p className="text-sm text-fg-muted">No drafts.</p>}
      <h2 className={heading}>Published</h2>
      {published.map((article) => (
        <WritingRow key={article.id} article={article} />
      ))}
      {published.length === 0 && <p className="text-sm text-fg-muted">Nothing published.</p>}
      <h2 className={heading}>Leetcode</h2>
      <p className="text-sm text-fg-muted">{solutions.length} solutions. To change one, open it under Leetcode.</p>
    </main>
  );
}
