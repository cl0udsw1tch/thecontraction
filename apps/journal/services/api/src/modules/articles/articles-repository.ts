import type { Database } from "../../database.js";
import type { Prisma } from "../../generated/client.js";

const LISTING = { id: true, slug: true, title: true, tags: true, summary: true, formula: true, excerpt: true, figures: true, publishedAt: true, pdfPages: true } as const;

/** Only ever finds what is published. */
export class ArticlesRepository {
  constructor(private readonly database: Database) {}

  /** Articles with all of the words, which must be folded. */
  list(words: string[]) {
    const where: Prisma.ArticleWhereInput = { isPublished: true, AND: words.map((word) => ({ search: { contains: word.replace(/[\\%_]/g, "\\$&") } })) /* Prisma leaves the wildcards of LIKE as they are */ };
    return this.database.article.findMany({ where, select: LISTING, orderBy: [{ publishedAt: "desc" }, { id: "asc" }] });
  }

  find(slug: string) {
    return this.database.article.findFirst({ where: { slug, isPublished: true }, select: { ...LISTING, document: true } });
  }

  files(slug: string) {
    return this.database.article.findFirst({ where: { slug, isPublished: true }, select: { id: true, paperId: true, figures: true, pdfPages: true } });
  }
}
