import { z } from "zod";

/**
 * The HTTP protocol of `POST /renders`. Provisional: it is revisited when the document format is decided.
 * Clients (babel-api, the embeddable web UI) keep their own copy of these shapes on purpose, so no app's build
 * depends on another's.
 */

/** A relative path with forward slashes: no leading slash, no `..`, no empty segments. */
export const filePathSchema = z
  .string()
  .min(1)
  .max(500)
  .refine(
    (value) => !value.startsWith("/") && !value.includes("\\") && value.split("/").every((part) => part !== "" && part !== "." && part !== ".."),
    "Must be a relative path without '.', '..' or empty segments",
  );

export const renderRequestSchema = z.object({
  /** Path of the main file. Renderers pick a sensible default when omitted. */
  entry: filePathSchema.optional(),
  format: z.enum(["html", "pdf"]).optional(),
  /** Which renderer to use; the server's default when omitted. */
  renderer: z.string().min(1).optional(),
  files: z.array(z.object({ path: filePathSchema, contentBase64: z.string() })).max(2000),
});
export type RenderRequest = z.infer<typeof renderRequestSchema>;

export const artifactKindSchema = z.enum(["html", "pdf", "log"]);

export const renderResponseSchema = z.object({
  /** False when the document could not be rendered; `log` says why. */
  ok: z.boolean(),
  artifacts: z.array(
    z.object({
      kind: artifactKindSchema,
      name: z.string(),
      mime: z.string(),
      contentBase64: z.string(),
    }),
  ),
  log: z.string(),
});
export type RenderResponse = z.infer<typeof renderResponseSchema>;

export const healthResponseSchema = z.object({
  status: z.literal("ok"),
  renderers: z.array(z.string()),
});
export type HealthResponse = z.infer<typeof healthResponseSchema>;
