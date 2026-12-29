import { z } from "zod";

const configSchema = z.object({
  JOURNAL_API_PORT: z.coerce.number().int().positive().default(4001),
  JOURNAL_DATABASE_URL: z.string().min(1),
  /** Base URL of paper-editor-api. */
  JOURNAL_PAPER_EDITOR_URL: z.url().default("http://localhost:5110"),
  /** Where PDFs are kept: a folder, or `s3://bucket`. */
  JOURNAL_FILES: z.string().min(1),
  /** "false" only where the site is opened without https, such as on this machine. */
  JOURNAL_SECURE_COOKIE: z.enum(["true", "false"]).default("true"),
});

export interface Config {
  port: number;
  databaseUrl: string;
  paperEditorUrl: string;
  files: string;
  secureCookie: boolean;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const parsed = configSchema.parse(env);
  return {
    port: parsed.JOURNAL_API_PORT,
    databaseUrl: parsed.JOURNAL_DATABASE_URL,
    paperEditorUrl: parsed.JOURNAL_PAPER_EDITOR_URL.replace(/\/$/, ""),
    files: parsed.JOURNAL_FILES,
    secureCookie: parsed.JOURNAL_SECURE_COOKIE === "true",
  };
}
