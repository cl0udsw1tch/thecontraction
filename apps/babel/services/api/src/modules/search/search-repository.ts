import { Prisma, type PrismaClient } from "@thecontraction/babel-db";

export class SearchRepository {
  constructor(private readonly database: PrismaClient) {}

  async revisions(owner: string): Promise<Map<string, number>> {
    const rows = await this.database.paperText.findMany({ where: { owner }, select: { paperId: true, revision: true } });
    return new Map(rows.map(({ paperId, revision }) => [paperId, revision]));
  }

  /** Two searches may do this at the same time: the newer revision stays. */
  async store(owner: string, paperId: string, revision: number, { text, search }: { text: string; search: string }): Promise<void> {
    await this.database.$executeRaw`
      INSERT INTO "PaperText" ("paperId", "owner", "revision", "text", "search") VALUES (${paperId}::uuid, ${owner}, ${revision}, ${text}, ${search})
      ON CONFLICT ("paperId") DO UPDATE SET "revision" = excluded."revision", "text" = excluded."text", "search" = excluded."search"
      WHERE "PaperText"."revision" < excluded."revision"`;
  }

  async delete(paperIds: string[]): Promise<void> {
    await this.database.paperText.deleteMany({ where: { paperId: { in: paperIds } } });
  }

  /** Papers of the owner with all of the words, which must be folded. There must be at least one. */
  find(owner: string, words: string[]): Promise<{ paperId: string; text: string }[]> {
    const hasWords = Prisma.join(words.map((word) => Prisma.sql`strpos("search", ${word}) > 0`), " AND ");
    return this.database.$queryRaw`SELECT "paperId", "text" FROM "PaperText" WHERE "owner" = ${owner} AND ${hasWords}`;
  }
}
