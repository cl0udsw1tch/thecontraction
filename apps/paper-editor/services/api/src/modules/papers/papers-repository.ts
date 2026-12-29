import type { Paper } from "@thecontraction/paper-contracts";
import type { Database } from "../../database.js";
import type { Prisma } from "../../generated/client.js";

export interface PaperFilter {
  app?: string | undefined;
  tag?: string | undefined;
}

const DETAILS = { id: true, revision: true, apps: true, createdAt: true, updatedAt: true } as const;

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

  list({ app, tag }: PaperFilter) {
    return this.database.paper.findMany({
      where: { ...(app !== undefined && { apps: { has: app } }), ...(tag !== undefined && { tags: { has: tag } }) },
      select: { ...DETAILS, title: true, authors: true, tags: true },
      orderBy: [{ updatedAt: "desc" }, { id: "asc" }],
    });
  }

  create(apps: string[], paper: Paper) {
    return this.database.paper.create({ data: { apps, ...toColumns(paper) }, select: DETAILS });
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
