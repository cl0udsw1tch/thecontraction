/**
 * The postMessage protocol between a host page and the embedded `/embed` page. Provisional, like the render protocol.
 * Hosts keep their own copy of these shapes; they don't import code from this app.
 *
 *   embed -> host   { source: "paper-renderer", type: "ready" }
 *   host  -> embed  { source: "paper-renderer", type: "render", files, entry?, format?, renderer? }
 *   embed -> host   { source: "paper-renderer", type: "rendered", ok, log }
 *   embed -> host   { source: "paper-renderer", type: "error", message }
 *
 * The embed only accepts messages from the parent window, from an origin in PAPER_RENDERER_EMBED_ALLOWED_ORIGINS.
 */
export const MESSAGE_SOURCE = "paper-renderer";

export interface RenderMessage {
  source: typeof MESSAGE_SOURCE;
  type: "render";
  files: { path: string; contentBase64: string }[];
  entry?: string;
  format?: "html" | "pdf";
  renderer?: string;
}

export type EmbedMessage =
  | { source: typeof MESSAGE_SOURCE; type: "ready" }
  | { source: typeof MESSAGE_SOURCE; type: "rendered"; ok: boolean; log: string }
  | { source: typeof MESSAGE_SOURCE; type: "error"; message: string };

export function isRenderMessage(value: unknown): value is RenderMessage {
  if (typeof value !== "object" || value === null) return false;
  const message = value as Record<string, unknown>;
  return message.source === MESSAGE_SOURCE && message.type === "render" && Array.isArray(message.files);
}

/** Comma-separated origins from the environment; defaults to babel-web's local origin. */
export function parseAllowedOrigins(value: string | undefined): string[] {
  const origins = (value ?? "http://localhost:5100")
    .split(",")
    .map((origin) => origin.trim())
    .filter((origin) => origin !== "");
  return origins;
}
