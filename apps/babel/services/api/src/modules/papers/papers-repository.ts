import type { PrismaClient } from "@thecontraction/babel-db";

/** Which folder each paper is in. The papers themselves are in the paper editor. */
export class PapersRepository {
  constructor(private readonly database: PrismaClient) {}

  async folders(): Promise<Map<string, string>> {
    const rows = await this.database.paperFolder.findMany();
    return new Map(rows.map(({ paperId, folderId }) => [paperId, folderId]));
  }

  async setFolder(paperId: string, folderId: string | null): Promise<void> {
    if (folderId === null) await this.database.paperFolder.deleteMany({ where: { paperId } });
    else await this.database.paperFolder.upsert({ where: { paperId }, create: { paperId, folderId }, update: { folderId } });
  }
}
