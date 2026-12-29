import type { ArticleDetails } from "@thecontraction/journal-contracts";
import type { Flow, Inline, Paper } from "@thecontraction/paper-contracts";
import type { Database } from "../../database.js";
import type { Prisma } from "../../generated/client.js";

/** Long, and never needed for writing. */
const PUBLISHED_TEXT = { document: true, search: true, excerpt: true } as const;

export interface PublishedVersion {
  slug: string;
  publishedAt: Date;
  revision: number;
  paper: Paper;
  title: Inline[];
  tags: string[];
  excerpt: Flow[];
  figures: string[];
  search: string;
}

const json = (value: unknown) => value as Prisma.InputJsonValue;

export class WritingRepository {
  constructor(private readonly database: Database) {}

  list() {
    return this.database.article.findMany({ omit: PUBLISHED_TEXT });
  }

  find(id: string) {
    return this.database.article.findUnique({ where: { id }, omit: PUBLISHED_TEXT });
  }

  async create(paperId: string, details: ArticleDetails): Promise<string> {
    return (await this.database.article.create({ data: { paperId, ...details }, select: { id: true } })).id;
  }

  async change(id: string, details: ArticleDetails): Promise<boolean> {
    return (await this.database.article.updateMany({ where: { id }, data: details })).count > 0;
  }

  async publish(id: string, { paper, title, excerpt, ...version }: PublishedVersion): Promise<void> {
    await this.database.article.update({ where: { id }, data: { ...version, document: json(paper), title: json(title), excerpt: json(excerpt), isPublished: true } });
  }

  /** What readers see is there already: a PDF, which isn't written here. */
  async show(id: string, slug: string, publishedAt: Date): Promise<void> {
    await this.database.article.update({ where: { id }, data: { slug, publishedAt, isPublished: true } });
  }

  async takeDown(id: string): Promise<boolean> {
    return (await this.database.article.updateMany({ where: { id }, data: { isPublished: false } })).count > 0;
  }

  async delete(id: string): Promise<void> {
    await this.database.article.deleteMany({ where: { id, isPublished: false } });
  }
}
