import type { Folder, PaperListing } from "@thecontraction/babel-contracts";
import { withFoldersInside } from "./folders";
import { plainTitle } from "./titles";

export const NO_FOLDER = "none";

/** What the library shows. Kept in the page's address. */
export interface LibraryFilter {
  /** A folder's id, NO_FOLDER, or null for all papers. */
  folder: string | null;
  /** Papers must have all of them. */
  tags: string[];
  query: string;
  sort: "changed" | "title";
}

export function parseFilter(params: URLSearchParams): LibraryFilter {
  return {
    folder: params.get("folder"),
    tags: [...new Set(params.getAll("tag"))],
    query: params.get("q") ?? "",
    sort: params.get("sort") === "title" ? "title" : "changed",
  };
}

/** "" when nothing is chosen, otherwise with the question mark. */
export function filterAddress({ folder, tags, query, sort }: LibraryFilter): string {
  const params = new URLSearchParams();
  if (folder !== null) params.set("folder", folder);
  for (const tag of tags) params.append("tag", tag);
  if (query.trim() !== "") params.set("q", query);
  if (sort === "title") params.set("sort", sort);
  return params.size === 0 ? "" : `?${params}`;
}

export function papersInFolder(papers: PaperListing[], folders: Folder[], folder: string | null): PaperListing[] {
  if (folder === null) return papers;
  if (folder === NO_FOLDER) return papers.filter(({ folderId }) => folderId === null);
  const inside = withFoldersInside(folders, folder);
  return papers.filter(({ folderId }) => folderId !== null && inside.has(folderId));
}

export const withTags = (papers: PaperListing[], tags: string[]) => papers.filter((paper) => tags.every((tag) => paper.tags.includes(tag)));

/** Every tag in use, in alphabetical order. */
export const allTags = (papers: PaperListing[]) => [...new Set(papers.flatMap(({ tags }) => tags))].sort((a, b) => a.localeCompare(b));

/** Papers arrive with the newest change first. */
export const sorted = (papers: PaperListing[], sort: LibraryFilter["sort"]) =>
  sort === "changed" ? papers : [...papers].sort((a, b) => plainTitle(a.title).localeCompare(plainTitle(b.title)));
