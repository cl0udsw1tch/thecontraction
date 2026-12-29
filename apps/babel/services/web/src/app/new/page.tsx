import type { Metadata } from "next";
import { getLibrary } from "@/lib/server-api";
import { folderRows } from "@/lib/folders";
import { allTags } from "@/lib/library-filter";
import { NewPaper } from "./new-paper";

export const metadata: Metadata = { title: "New paper" };

export default async function NewPaperPage({ searchParams }: { searchParams: Promise<{ folder?: string | string[] }> }) {
  const [{ folder }, { papers, folders }] = await Promise.all([searchParams, getLibrary()]);
  const latest = papers.reduce<(typeof papers)[number] | null>((last, paper) => (last && last.createdAt >= paper.createdAt ? last : paper), null);
  return (
    <NewPaper
      rows={folderRows(folders)}
      tags={allTags(papers)}
      authors={latest?.authors ?? []}
      folder={folders.find(({ id }) => id === folder)?.id ?? ""}
    />
  );
}
