import { z } from "zod";

const configSchema = z.object({
  PAPER_EDITOR_API_PORT: z.coerce.number().int().positive().default(5110),
  PAPER_EDITOR_DATABASE_URL: z.string().min(1),
  /** Where images are kept: a folder, or `s3://bucket`. */
  PAPER_EDITOR_IMAGES: z.string().min(1),
});

export interface Config {
  port: number;
  databaseUrl: string;
  images: string;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const parsed = configSchema.parse(env);
  return { port: parsed.PAPER_EDITOR_API_PORT, databaseUrl: parsed.PAPER_EDITOR_DATABASE_URL, images: parsed.PAPER_EDITOR_IMAGES };
}
