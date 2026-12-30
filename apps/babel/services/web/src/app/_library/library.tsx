"use client";

import { searchWords, type Folder, type PaperListing } from "@thecontraction/babel-contracts";
import { buttonVariants } from "@thecontraction/ui-components/button";
import { cn } from "@thecontraction/ui-components/cn";
import { Input } from "@thecontraction/ui-components/input";
import { Select } from "@thecontraction/ui-components/select";
import { Toast } from "@thecontraction/ui-components/toast";
import { TogglePill } from "@thecontraction/ui-components/toggle-pill";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { rememberLibrary } from "@/components/library-link";
import { TopBar } from "@/components/top-bar";
import { folderRows } from "@/lib/folders";
import { allTags, filterAddress, NO_FOLDER, papersInFolder, parseFilter, sorted, withTags, type LibraryFilter } from "@/lib/library-filter";
import { FolderDialog, FolderMenu } from "./folder-controls";
import { PaperRow } from "./paper-row";
import { useSearch } from "./use-search";

export function Library({ papers, folders }: { papers: PaperListing[]; folders: Folder[] }) {
  const router = useRouter();
  const params = useSearchParams();
  const filter = useMemo(() => parseFilter(new URLSearchParams(params)), [params]);
  // Typing can't wait for the address to follow
  const [query, setQuery] = useState(filter.query);
  const search = useSearch(query, papers);
  const [problem, setProblem] = useState<{ text: string } | null>(null);
  const [isAddingFolder, setAddingFolder] = useState(false);

  /** Changes something on the server and shows the result. */
  const run = useCallback(
    async (action: () => Promise<unknown>) => {
      try {
        await action();
      } catch (error) {
        setProblem({ text: error instanceof Error ? error.message : String(error) });
      }
      router.refresh();
    },
    [router],
  );

  // From the address and not from `filter`, which may be a moment behind when two things are clicked quickly
  const change = (part: Partial<LibraryFilter> | ((now: LibraryFilter) => Partial<LibraryFilter>)) => {
    const now = parseFilter(new URLSearchParams(window.location.search));
    const next = { ...now, ...(typeof part === "function" ? part(now) : part) };
    window.history.replaceState(null, "", filterAddress(next) || window.location.pathname);
  };
  useEffect(() => rememberLibrary(filterAddress(filter)), [filter]);

  const rows = useMemo(() => folderRows(folders), [folders]);
  const openFolder = rows.find(({ id }) => id === filter.folder);
  const folder = openFolder || filter.folder === NO_FOLDER ? filter.folder : null;
  const words = searchWords(query);
  const found = papersInFolder(papers, folders, folder).filter(({ id }) => search.snippets === null || search.snippets.has(id));
  const tags = [...new Set([...allTags(papers), ...filter.tags])];
  const shown = sorted(withTags(found, filter.tags), filter.sort);
  const countIn = (id: string | null) => papersInFolder(papers, folders, id).length;

  const place = (id: string | null, name: string, depth = 0) => (
    <button
      key={id ?? "all"}
      type="button"
      aria-pressed={folder === id}
      onClick={() => change({ folder: id })}
      style={{ "--indent": `${10 + depth * 16}px` } as React.CSSProperties}
      className={cn(
        "flex h-9 shrink-0 cursor-pointer items-center justify-between gap-2 rounded-md bg-surface px-2.5 text-left hover:bg-surface-2 md:bg-transparent md:pl-(--indent)",
        folder === id && "bg-surface-3 hover:bg-surface-3 md:bg-surface-3",
      )}
    >
      <span className="truncate">{name}</span>
      <span className="text-[13px] text-fg-muted">{countIn(id)}</span>
    </button>
  );

  return (
    <>
      <TopBar>
        <h1 className="flex-1 text-[17px] font-semibold">Babel</h1>
        {/* Not a Link: this leads to Auth0 */}
        <a href="/auth/logout" className={buttonVariants({ variant: "ghost" })}>
          Log out
        </a>
        <Link href={openFolder ? `/new?folder=${openFolder.id}` : "/new"} className={buttonVariants()}>
          New paper
        </Link>
      </TopBar>
      <div className="grid flex-1 grid-cols-[minmax(0,1fr)] grid-rows-[auto_1fr] text-[15px] md:grid-cols-[240px_minmax(0,1fr)] md:grid-rows-1">
        <nav aria-label="Folders" className="flex gap-1.5 overflow-x-auto border-b border-border p-3 md:flex-col md:gap-0.5 md:overflow-visible md:border-r md:border-b-0 md:pt-5">
          <h2 className="mb-1 hidden px-2.5 text-[13px] font-medium text-fg-muted md:block">Folders</h2>
          {place(null, "All papers")}
          {rows.map((row) => place(row.id, row.name, row.depth))}
          {place(NO_FOLDER, "Not in a folder")}
          <button type="button" onClick={() => setAddingFolder(true)} className="h-9 shrink-0 cursor-pointer rounded-md px-2.5 text-left text-fg-muted hover:bg-surface-2 hover:text-fg">
            + Folder
          </button>
        </nav>
        <main className="w-full max-w-[1080px] px-4 py-6 sm:px-6 lg:px-10">
          <div className="grid gap-2.5 sm:grid-cols-[minmax(0,1fr)_190px]">
            <Input
              type="search"
              aria-label="Search papers"
              placeholder="Search titles, tags and text"
              maxLength={200}
              className="h-10 text-base sm:text-[15px]"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                change({ query: event.target.value });
              }}
            />
            <Select aria-label="Order" className="[&>select]:h-10" value={filter.sort} onChange={(event) => change({ sort: event.target.value === "title" ? "title" : "changed" })}>
              <option value="changed">Last changed</option>
              <option value="title">Title</option>
            </Select>
          </div>
          {tags.length > 0 && (
            <div role="group" aria-label="Filter by tags" className="mt-3.5 flex flex-wrap gap-2">
              {tags.map((tag) => {
                const isOn = filter.tags.includes(tag);
                return (
                  <TogglePill
                    key={tag}
                    pressed={isOn}
                    disabled={!isOn && withTags(found, [...filter.tags, tag]).length === 0}
                    onPressedChange={() => change((now) => ({ tags: now.tags.includes(tag) ? now.tags.filter((other) => other !== tag) : [...now.tags, tag] }))}
                  >
                    {tag}
                  </TogglePill>
                );
              })}
              {filter.tags.length > 0 && (
                <button type="button" onClick={() => change({ tags: [] })} className="h-9 cursor-pointer px-2 text-sm text-fg-muted hover:text-fg">
                  Clear
                </button>
              )}
            </div>
          )}
          <div className="mt-6 mb-1.5 flex min-h-9 items-center gap-3">
            <h2 className="truncate text-2xl font-semibold">{openFolder?.name ?? (folder === NO_FOLDER ? "Not in a folder" : "All papers")}</h2>
            <span className="shrink-0 text-fg-muted" role="status">
              {shown.length} {shown.length === 1 ? "paper" : "papers"}
            </span>
            {openFolder && <FolderMenu key={openFolder.id} folder={openFolder} rows={rows} run={run} onDeleted={() => change({ folder: null })} />}
          </div>
          {search.problem && <p role="alert" className="border-t border-border py-4 text-negative">{search.problem}</p>}
          <ul className="border-b border-border">
            {shown.map((paper) => (
              <PaperRow key={paper.id} paper={paper} rows={rows} folderName={folder === null ? rows.find(({ id }) => id === paper.folderId)?.name : undefined} words={words} snippet={search.snippets?.get(paper.id) ?? null} run={run} />
            ))}
          </ul>
          {shown.length === 0 && (
            <p className="py-12 text-fg-muted">
              {query.trim() !== "" ? `Nothing found for "${query.trim()}" here.` : papers.length === 0 ? "No papers yet. New paper starts the first one." : "No papers here yet."}
            </p>
          )}
        </main>
      </div>
      {isAddingFolder && <FolderDialog rows={rows} inside={openFolder?.id ?? null} onClose={() => setAddingFolder(false)} onSaved={() => router.refresh()} />}
      {problem && (
        <Toast key={problem.text} onClose={() => setProblem(null)}>
          {problem.text}
        </Toast>
      )}
    </>
  );
}
