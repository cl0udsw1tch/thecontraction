import { z } from "zod";

const configSchema = z.object({
  PAPER_RENDERER_API_PORT: z.coerce.number().int().positive().default(5110),
  /** Name of the renderer used when a request doesn't pick one. */
  PAPER_RENDERER_DEFAULT_RENDERER: z.string().default("placeholder-html"),
  /** Largest request body accepted, in megabytes. */
  PAPER_RENDERER_MAX_REQUEST_MB: z.coerce.number().positive().default(64),
});

export interface Config {
  port: number;
  defaultRenderer: string;
  maxRequestMegabytes: number;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const parsed = configSchema.parse(env);
  return {
    port: parsed.PAPER_RENDERER_API_PORT,
    defaultRenderer: parsed.PAPER_RENDERER_DEFAULT_RENDERER,
    maxRequestMegabytes: parsed.PAPER_RENDERER_MAX_REQUEST_MB,
  };
}
