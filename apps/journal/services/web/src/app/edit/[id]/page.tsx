import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getWritingOf } from "@/lib/server-api";
import { EditArticle } from "./edit-article";

export const metadata: Metadata = { title: "Edit" };

/** The text is opened in the browser, so that editing never starts from a page the browser kept from earlier. */
export default async function EditArticlePage({ params }: { params: Promise<{ id: string }> }) {
  const article = await getWritingOf((await params).id);
  if (article?.kind !== "paper") notFound();
  return <EditArticle key={article.id} article={article} />;
}
