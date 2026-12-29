import { defineConfig } from "prisma/config";

// `prisma generate` needs no database, so a missing URL must not fail it; migrate commands do need a real one.
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  datasource: {
    url: process.env.PAPER_EDITOR_DATABASE_URL ?? "postgresql://paper_editor:paper_editor@localhost:5112/paper_editor",
  },
});
