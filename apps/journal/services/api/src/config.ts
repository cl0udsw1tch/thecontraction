import { readAccessSettings, type AccessSettings } from "@thecontraction/auth/api";
import { z } from "zod";

const configSchema = z.object({
  JOURNAL_API_PORT: z.coerce.number().int().positive().default(4001),
  JOURNAL_DATABASE_URL: z.string().min(1),
  /** Base URL of paper-editor-api. */
  JOURNAL_PAPER_EDITOR_URL: z.url().default("http://localhost:5110"),
  /** Where PDFs are kept: a folder, or `s3://bucket`. */
  JOURNAL_FILES: z.string().min(1),
});

export interface Config {
  port: number;
  databaseUrl: string;
  paperEditorUrl: string;
  files: string;
  /** Null when logging in isn't set up. */
  access: AccessSettings | null;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const parsed = configSchema.parse(env);
  return {
    port: parsed.JOURNAL_API_PORT,
    databaseUrl: parsed.JOURNAL_DATABASE_URL,
    paperEditorUrl: parsed.JOURNAL_PAPER_EDITOR_URL.replace(/\/$/, ""),
    files: parsed.JOURNAL_FILES,
    access: readAccessSettings("JOURNAL", "JOURNAL_OWNER_ID", env),
  };
}
