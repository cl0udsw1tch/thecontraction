import { defineConfig } from "prisma/config";

// `prisma generate` needs no database, so a missing URL must not fail it; migrate commands do need a real one.
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  datasource: {
    url: process.env.JOURNAL_DATABASE_URL ?? "postgresql://journal:journal@localhost:4002/journal",
  },
});
