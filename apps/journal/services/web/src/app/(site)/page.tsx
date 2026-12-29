import { getArticles } from "@/lib/server-api";
import { ArticleList } from "./_articles/article-list";

export default async function ArticlesPage() {
  return <ArticleList articles={await getArticles()} />;
}
