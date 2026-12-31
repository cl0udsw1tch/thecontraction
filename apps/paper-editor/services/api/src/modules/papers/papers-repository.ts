import type { Paper } from "@thecontraction/paper-contracts";
import type { Database } from "../../database.js";
import { Prisma } from "../../generated/client.js";

export interface PaperFilter {
  owner?: string | undefined;
  app?: string | undefined;
  tag?: string | undefined;
}

export interface NewPaper {
  /** Made by the database when left out. */
  id?: string | undefined;
  owner: string;
  apps: string[];
}

const ALREADY_THERE = "P2002";
const DETAILS = { id: true, revision: true, publishedRevision: true, apps: true, createdAt: true, updatedAt: true } as const;

/** Postgres can't hold a NUL character in a text column. The document itself keeps it. */
const toColumn = (values: string[]) => values.map((value) => value.replaceAll("\0", ""));
const toColumns = (paper: Paper) => ({
  // A paper is plain JSON; Prisma's type for that doesn't accept interfaces
  document: paper as unknown as Prisma.InputJsonObject,
  title: paper.title,
  authors: toColumn(paper.authors),
  tags: toColumn(paper.tags),
});

export class PapersRepository {
  constructor(private readonly database: Database) {}

  list({ owner, app, tag }: PaperFilter) {
    return this.database.paper.findMany({
      where: { ...(owner !== undefined && { owner }), ...(app !== undefined && { apps: { has: app } }), ...(tag !== undefined && { tags: { has: tag } }) },
      select: { ...DETAILS, title: true, authors: true, tags: true },
      orderBy: [{ updatedAt: "desc" }, { id: "asc" }],
    });
  }

  /** Null when there is a paper with that id already. */
  async create({ id, owner, apps }: NewPaper, paper: Paper) {
    try {
      return await this.database.paper.create({ data: { ...(id !== undefined && { id }), owner, apps, ...toColumns(paper) }, select: DETAILS });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === ALREADY_THERE) return null;
      throw error;
    }
  }

  findOwned(id: string, owner: string) {
    return this.database.paper.findUnique({ where: { id, owner }, select: DETAILS });
  }

  findPublished(id: string) {
    return this.database.paper.findUnique({ where: { id }, select: { publishedDocument: true, publishedRevision: true } });
  }

  /** False when there is no such paper at that revision. One statement, so a save can't come in between. */
  async publish(id: string, revision: number): Promise<boolean> {
    const count = await this.database.$executeRaw`
      UPDATE "Paper" SET "publishedDocument" = "document", "publishedRevision" = "revision" WHERE "id" = ${id}::uuid AND "revision" = ${revision}`;
    return count > 0;
  }

  find(id: string) {
    return this.database.paper.findUnique({ where: { id }, select: { ...DETAILS, document: true } });
  }

  async revisionOf(id: string): Promise<number | null> {
    return (await this.database.paper.findUnique({ where: { id }, select: { revision: true } }))?.revision ?? null;
  }

  /** Null when there is no such paper at that revision. One statement, so two saves can't both succeed. */
  async save(id: string, revision: number, paper: Paper) {
    const [saved] = await this.database.paper.updateManyAndReturn({
      where: { id, revision },
      data: { ...toColumns(paper), revision: { increment: 1 }, updatedAt: new Date() },
      select: { revision: true, updatedAt: true },
    });
    return saved ?? null;
  }

  async setApps(id: string, apps: string[]): Promise<boolean> {
    return (await this.database.paper.updateMany({ where: { id }, data: { apps } })).count > 0;
  }

  async delete(id: string): Promise<boolean> {
    return (await this.database.paper.deleteMany({ where: { id } })).count > 0;
  }
}
