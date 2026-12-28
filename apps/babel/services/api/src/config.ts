import { z } from "zod";

const configSchema = z.object({
  BABEL_API_PORT: z.coerce.number().int().positive().default(5101),
  BABEL_DATABASE_URL: z.string().min(1),
  /** Folder where uploaded and saved file contents are stored. */
  BABEL_BLOB_DIR: z.string().min(1).default("./data/blobs"),
  /** Base URL of paper-renderer-api, without a trailing slash. */
  BABEL_PAPER_RENDERER_URL: z.string().url().default("http://localhost:5110"),
  /** Origin of babel-web, allowed to call this API from the browser. */
  BABEL_WEB_ORIGIN: z.string().url().default("http://localhost:5100"),
});

export interface Config {
  port: number;
  databaseUrl: string;
  blobDir: string;
  paperRendererUrl: string;
  webOrigin: string;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const parsed = configSchema.parse(env);
  return {
    port: parsed.BABEL_API_PORT,
    databaseUrl: parsed.BABEL_DATABASE_URL,
    blobDir: parsed.BABEL_BLOB_DIR,
    paperRendererUrl: parsed.BABEL_PAPER_RENDERER_URL.replace(/\/$/, ""),
    webOrigin: parsed.BABEL_WEB_ORIGIN,
  };
}
