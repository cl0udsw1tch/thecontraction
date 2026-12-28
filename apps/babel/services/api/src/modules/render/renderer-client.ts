import { z } from "zod";

/**
 * Client for paper-renderer-api. These schemas are babel's own copy of the documented protocol
 * (see apps/paper-renderer/README.md); babel does not import code from paper-renderer.
 */
const renderResponseSchema = z.object({
  ok: z.boolean(),
  artifacts: z.array(
    z.object({
      kind: z.enum(["html", "pdf", "log"]),
      name: z.string(),
      mime: z.string(),
      contentBase64: z.string(),
    }),
  ),
  log: z.string(),
});
export type RenderResult = z.infer<typeof renderResponseSchema>;

export interface RenderRequest {
  entry?: string;
  format?: "html" | "pdf";
  renderer?: string;
  files: { path: string; contentBase64: string }[];
}

export class RendererClient {
  constructor(
    private readonly baseUrl: string,
    private readonly timeoutMs = 120_000,
  ) {}

  /** True when paper-renderer-api answers its health endpoint. Never throws. */
  async isHealthy(): Promise<boolean> {
    try {
      const response = await fetch(`${this.baseUrl}/health`, { signal: AbortSignal.timeout(2_000) });
      return response.ok;
    } catch {
      return false;
    }
  }

  async render(request: RenderRequest): Promise<RenderResult> {
    const response = await fetch(`${this.baseUrl}/renders`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(request),
      signal: AbortSignal.timeout(this.timeoutMs),
    });
    if (!response.ok) throw new Error(`paper-renderer answered HTTP ${response.status}`);
    return renderResponseSchema.parse(await response.json());
  }
}
