import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createDatabaseClient, type PrismaClient } from "./index.js";

// Needs a migrated Postgres: BABEL_TEST_DATABASE_URL=postgresql://... npm test -w @thecontraction/babel-db
const databaseUrl = process.env.BABEL_TEST_DATABASE_URL;

describe.skipIf(!databaseUrl)("babel database", () => {
  let database: PrismaClient;

  beforeAll(() => {
    database = createDatabaseClient(databaseUrl!);
  });
  afterAll(async () => {
    await database.$disconnect();
  });

  it("stores a project, a file, a revision of it, and finds it by full-text search", async () => {
    const sha256 = "a".repeat(64);
    await database.blob.upsert({ where: { sha256 }, create: { sha256, size: 5 }, update: {} });
    const project = await database.project.create({
      data: {
        title: `Test paper ${crypto.randomUUID()}`,
        files: { create: { path: "main.tex", blobSha256: sha256, mime: "text/x-tex", isText: true } },
        revisions: {
          create: {
            kind: "manual",
            label: "first",
            entries: { create: { path: "main.tex", blobSha256: sha256, mime: "text/x-tex", isText: true } },
          },
        },
      },
      include: { files: true, revisions: { include: { entries: true } } },
    });
    try {
      expect(project.files).toHaveLength(1);
      expect(project.revisions[0]?.entries).toHaveLength(1);

      await database.$executeRaw`
        INSERT INTO "FileIndex" ("projectId", "path", "search")
        VALUES (${project.id}::uuid, 'main.tex', to_tsvector('english', 'the eigenvalue problem'))`;
      const hits = await database.$queryRaw<{ projectId: string }[]>`
        SELECT "projectId" FROM "FileIndex" WHERE "search" @@ plainto_tsquery('english', 'eigenvalues')`;
      expect(hits.map((hit) => hit.projectId)).toContain(project.id);
    } finally {
      await database.project.delete({ where: { id: project.id } });
    }
  });

  it("refuses a second folder with the same name under the same parent", async () => {
    const parent = await database.folder.create({ data: { name: `parent ${crypto.randomUUID()}` } });
    try {
      await database.folder.create({ data: { name: "notes", parentId: parent.id } });
      await expect(database.folder.create({ data: { name: "notes", parentId: parent.id } })).rejects.toThrow();
    } finally {
      await database.folder.deleteMany({ where: { parentId: parent.id } });
      await database.folder.delete({ where: { id: parent.id } });
    }
  });
});
