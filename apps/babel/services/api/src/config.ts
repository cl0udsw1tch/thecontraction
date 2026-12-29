import { z } from "zod";

const configSchema = z.object({
  BABEL_API_PORT: z.coerce.number().int().positive().default(5101),
  BABEL_DATABASE_URL: z.string().min(1),
  /** Base URL of paper-editor-api, without a trailing slash. */
  BABEL_PAPER_EDITOR_URL: z.url().default("http://localhost:5110"),
});

export interface Config {
  port: number;
  databaseUrl: string;
  paperEditorUrl: string;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const parsed = configSchema.parse(env);
  return {
    port: parsed.BABEL_API_PORT,
    databaseUrl: parsed.BABEL_DATABASE_URL,
    paperEditorUrl: parsed.BABEL_PAPER_EDITOR_URL.replace(/\/$/, ""),
  };
}
