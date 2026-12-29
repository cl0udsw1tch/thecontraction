import { PDF_FILE, pageFile } from "@thecontraction/journal-contracts";
import { PaperView } from "@thecontraction/paper-reader";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FormulaTitle } from "@/components/formula-title";
import { Meta, Tag } from "@/components/meta";
import { PageTitle } from "@/components/page-title";
import { dayOf } from "@/lib/dates";
import { getArticle } from "@/lib/server-api";
import { plainText, plainTitle } from "@/lib/titles";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const article = await getArticle((await params).slug);
  return article ? { title: plainTitle(article.title), description: plainText(article.summary).slice(0, 200) } : {};
}

export default async function ArticlePage({ params }: Props) {
  const article = await getArticle((await params).slug);
  if (!article) notFound();
  const { content } = article;
  const fileUrl = (file: string) => `/api/articles/${article.slug}/files/${encodeURIComponent(file)}`;
  const date = dayOf(article.publishedAt);

  if (content.type === "paper") {
    return (
      <main className="article px-reading">
        <PaperView paper={content.paper} imageUrl={fileUrl} date={date} contents />
      </main>
    );
  }
  return (
    <main className="px-reading py-5">
      <PageTitle>
        <FormulaTitle title={article.title} />
      </PageTitle>
      <Meta className="mt-2 mb-3.5">
        <span>{date}</span>
        {article.tags.map((tag) => (
          <Tag key={tag}>{tag}</Tag>
        ))}
        <a href={fileUrl(PDF_FILE)} className="text-accent hover:underline">
          PDF, {content.pages} pages
        </a>
      </Meta>
      <div className="mx-auto grid max-w-275 gap-3.5">
        {Array.from({ length: content.pages }, (_, index) => (
          // eslint-disable-next-line @next/next/no-img-element -- the API serves it
          <img key={index} src={fileUrl(pageFile(index + 1))} alt={`Page ${index + 1}`} width={765} height={990} loading={index < 2 ? "eager" : "lazy"} className="h-auto w-full bg-white" />
        ))}
      </div>
    </main>
  );
}
