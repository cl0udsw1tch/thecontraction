import { Prisma, type PrismaClient } from "@thecontraction/babel-db";

export class SearchRepository {
  constructor(private readonly database: PrismaClient) {}

  async revisions(): Promise<Map<string, number>> {
    const rows = await this.database.paperText.findMany({ select: { paperId: true, revision: true } });
    return new Map(rows.map(({ paperId, revision }) => [paperId, revision]));
  }

  /** Two searches may do this at the same time: the newer revision stays. */
  async store(paperId: string, revision: number, { text, search }: { text: string; search: string }): Promise<void> {
    await this.database.$executeRaw`
      INSERT INTO "PaperText" ("paperId", "revision", "text", "search") VALUES (${paperId}::uuid, ${revision}, ${text}, ${search})
      ON CONFLICT ("paperId") DO UPDATE SET "revision" = excluded."revision", "text" = excluded."text", "search" = excluded."search"
      WHERE "PaperText"."revision" < excluded."revision"`;
  }

  async delete(paperIds: string[]): Promise<void> {
    await this.database.paperText.deleteMany({ where: { paperId: { in: paperIds } } });
  }

  /** Papers with all of the words, which must be folded. There must be at least one. */
  find(words: string[]): Promise<{ paperId: string; text: string }[]> {
    const hasWords = Prisma.join(words.map((word) => Prisma.sql`strpos("search", ${word}) > 0`), " AND ");
    return this.database.$queryRaw`SELECT "paperId", "text" FROM "PaperText" WHERE ${hasWords}`;
  }
}
