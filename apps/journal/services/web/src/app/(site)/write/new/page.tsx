import type { Metadata } from "next";
import { getWriting } from "@/lib/server-api";
import { NewArticle } from "./new-article";

export const metadata: Metadata = { title: "New article" };

export default async function NewArticlePage() {
  const tags = (await getWriting()).flatMap((article) => article.tags);
  return <NewArticle tags={[...new Set(tags)]} />;
}
