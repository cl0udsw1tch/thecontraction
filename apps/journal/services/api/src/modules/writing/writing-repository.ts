import type { ArticleDetails } from "@thecontraction/journal-contracts";
import type { Flow, Inline } from "@thecontraction/paper-contracts";
import type { Database } from "../../database.js";
import type { Prisma } from "../../generated/client.js";

/** Long, and never needed for writing. */
const PUBLISHED_TEXT = { search: true, excerpt: true } as const;

export interface PublishedVersion {
  slug: string;
  publishedAt: Date;
  title: Inline[];
  tags: string[];
  excerpt: Flow[];
  figures: string[];
  search: string;
}

const json = (value: unknown) => value as Prisma.InputJsonValue;

export class WritingRepository {
  constructor(private readonly database: Database) {}

  list(owner: string) {
    return this.database.article.findMany({ where: { owner }, omit: PUBLISHED_TEXT });
  }

  /** Of every article, whoever wrote it: an address is only given once. */
  async slugs(): Promise<Set<string>> {
    const rows = await this.database.article.findMany({ where: { slug: { not: null } }, select: { slug: true } });
    return new Set(rows.map(({ slug }) => slug!));
  }

  find(owner: string, id: string) {
    return this.database.article.findUnique({ where: { id, owner }, omit: PUBLISHED_TEXT });
  }

  async create(owner: string, paperId: string, details: ArticleDetails): Promise<string> {
    return (await this.database.article.create({ data: { owner, paperId, ...details }, select: { id: true } })).id;
  }

  async change(owner: string, id: string, details: ArticleDetails): Promise<boolean> {
    return (await this.database.article.updateMany({ where: { id, owner }, data: details })).count > 0;
  }

  async publish(id: string, { title, excerpt, ...version }: PublishedVersion): Promise<void> {
    await this.database.article.update({ where: { id }, data: { ...version, title: json(title), excerpt: json(excerpt), isPublished: true } });
  }

  /** What readers see is there already: a PDF, which isn't written here. */
  async show(id: string, slug: string, publishedAt: Date): Promise<void> {
    await this.database.article.update({ where: { id }, data: { slug, publishedAt, isPublished: true } });
  }

  async takeDown(owner: string, id: string): Promise<boolean> {
    return (await this.database.article.updateMany({ where: { id, owner }, data: { isPublished: false } })).count > 0;
  }

  async delete(id: string): Promise<void> {
    await this.database.article.deleteMany({ where: { id, isPublished: false } });
  }
}
