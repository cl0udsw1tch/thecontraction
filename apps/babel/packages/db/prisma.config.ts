import { defineConfig } from "prisma/config";

// `prisma generate` needs no database, so a missing URL must not fail it; migrate commands do need a real one.
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  datasource: {
    url: process.env.BABEL_DATABASE_URL ?? "postgresql://babel:babel@localhost:5102/babel",
  },
});
