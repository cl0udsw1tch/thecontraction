import { z } from "zod";

const configSchema = z.object({
  TEX_EDITOR_API_PORT: z.coerce.number().int().positive().default(5110),
  /** Name of the renderer used when a request doesn't pick one. */
  TEX_EDITOR_DEFAULT_RENDERER: z.string().default("placeholder-html"),
  /** Largest request body accepted, in megabytes. */
  TEX_EDITOR_MAX_REQUEST_MB: z.coerce.number().positive().default(64),
});

export interface Config {
  port: number;
  defaultRenderer: string;
  maxRequestMegabytes: number;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const parsed = configSchema.parse(env);
  return {
    port: parsed.TEX_EDITOR_API_PORT,
    defaultRenderer: parsed.TEX_EDITOR_DEFAULT_RENDERER,
    maxRequestMegabytes: parsed.TEX_EDITOR_MAX_REQUEST_MB,
  };
}
