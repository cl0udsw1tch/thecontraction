import { z } from "zod";

const configSchema = z.object({
  PAPER_EDITOR_API_PORT: z.coerce.number().int().positive().default(5110),
  PAPER_EDITOR_DATABASE_URL: z.string().min(1),
});

export interface Config {
  port: number;
  databaseUrl: string;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const parsed = configSchema.parse(env);
  return { port: parsed.PAPER_EDITOR_API_PORT, databaseUrl: parsed.PAPER_EDITOR_DATABASE_URL };
}
