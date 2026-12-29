"use client";

import type { ArticleListing } from "@thecontraction/journal-contracts";
import { Input } from "@thecontraction/ui-components/input";
import { TogglePill } from "@thecontraction/ui-components/toggle-pill";
import Link from "next/link";
import { FormulaTitle } from "@/components/formula-title";
import { useFilter } from "@/lib/use-filter";
import { ArticleMeta, Cover, Summary } from "./article-parts";
import { useSearch } from "./use-search";

/** The newest article large, then the others. Filtering lists every article that matches. */
export function ArticleList({ articles }: { articles: ArticleListing[] }) {
  const { query, tags, setQuery, toggleTag } = useFilter();
  const { found, problem } = useSearch(query);
  const [newest, ...older] = articles;
  const isFiltered = tags.length > 0 || found !== null;
  const listed = (isFiltered ? articles : older).filter((article) => (found === null || found.has(article.slug)) && (tags.length === 0 || tags.some((tag) => article.tags.includes(tag))));
  const allTags = [...new Set([...articles.flatMap((article) => article.tags), ...tags])].sort((a, b) => a.localeCompare(b));

  if (newest === undefined) return <p className="px-reading py-16 text-fg-muted">Nothing has been published yet.</p>;
  return (
    <main className="px-reading">
      <Link href={`/articles/${newest.slug}`} className="group grid items-center gap-5 py-6 md:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] md:gap-11 md:py-8">
        <div>
          <h1 className="mb-3.5 font-serif text-[clamp(34px,4.6vw,54px)] leading-[1.06] font-medium group-hover:text-accent">
            <FormulaTitle title={newest.title} />
          </h1>
          <Summary article={newest} className="max-w-190 text-[17px]" />
          <ArticleMeta article={newest} />
        </div>
        <div className="max-md:order-first">
          <Cover article={newest} className="text-center text-[clamp(38px,5vw,84px)]" />
        </div>
      </Link>

      <div className="grid items-start gap-3.5 border-t border-border py-3 md:grid-cols-[minmax(0,1fr)_300px]">
        <div role="group" aria-label="Filter by tags" className="flex flex-wrap gap-2">
          {allTags.map((tag) => (
            <TogglePill key={tag} pressed={tags.includes(tag)} onPressedChange={() => toggleTag(tag)}>
              {tag}
            </TogglePill>
          ))}
        </div>
        <Input type="search" aria-label="Search articles" placeholder="Search articles" maxLength={200} value={query} onChange={(event) => setQuery(event.target.value)} className="h-10 text-base" />
      </div>

      {listed.map((article) => (
        <Link key={article.slug} href={`/articles/${article.slug}`} className="group grid items-center gap-3.5 border-t border-border py-5 md:grid-cols-[minmax(0,1fr)_minmax(0,26%)] md:gap-10">
          <div>
            <h2 className="font-serif text-[25px] leading-[1.2] font-medium group-hover:text-accent">
              <FormulaTitle title={article.title} />
            </h2>
            <Summary article={article} className="mt-1.5 max-w-250" />
            <ArticleMeta article={article} />
          </div>
          <div className="max-md:order-first">
            <Cover article={article} className="text-left text-2xl" />
          </div>
        </Link>
      ))}
      {problem !== null && (
        <p role="alert" className="border-t border-border py-10 text-negative">
          {problem}
        </p>
      )}
      {isFiltered && problem === null && listed.length === 0 && (
        <p role="status" className="border-t border-border py-10 text-fg-muted">
          No articles match.
        </p>
      )}
    </main>
  );
}
