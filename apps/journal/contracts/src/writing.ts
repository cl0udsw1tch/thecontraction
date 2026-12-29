import { inlineSchema, paperSchema, tagsSchema } from "@thecontraction/paper-contracts";
import { z } from "zod";

/** What journal keeps about an article beside its text. Shown in the list. */
export const articleDetailsSchema = z.strictObject({
  summary: z.string().trim().max(1000).regex(/^[^\0]*$/),
  /** TeX of the formula that stands in for a picture, or "". */
  formula: z.string().trim().max(500).regex(/^[^\0]*$/),
});
export type ArticleDetails = z.infer<typeof articleDetailsSchema>;

/** `POST /api/writing`: a new draft. The title is plain text; maths is added to it in the editor. */
export const createArticleSchema = articleDetailsSchema.extend({
  title: z.string().trim().max(1000).regex(/^[^\r\n\0]*$/),
  authors: paperSchema.shape.authors,
  tags: tagsSchema,
});
export type CreateArticle = z.infer<typeof createArticleSchema>;
export const createdArticleSchema = z.object({ id: z.uuid() });

/** An article as the author sees it. */
export const writingSchema = articleDetailsSchema.extend({
  id: z.uuid(),
  kind: z.enum(["paper", "pdf"]),
  title: z.array(inlineSchema),
  tags: z.array(z.string()),
  /** The article's address under `/articles/`. For one that was never published, what it would be now. */
  slug: z.string(),
  isPublished: z.boolean(),
  /** When it was first published. An article that was taken down keeps it. */
  publishedAt: z.iso.datetime().nullable(),
  editedAt: z.iso.datetime(),
  /** Published, and edited since. */
  hasChanges: z.boolean(),
});
export type Writing = z.infer<typeof writingSchema>;

/** Answer to `GET /api/writing`: latest change first. */
export const writingListSchema = z.object({ articles: z.array(writingSchema) });

/** Answer to `GET /api/writing/:id/paper`. */
export const openedPaperSchema = z.object({ revision: z.int().positive(), paper: paperSchema });
/** Answer to `PUT /api/writing/:id/paper` `{ revision, paper }`. 409 when `revision` is no longer the current one. */
export const savedPaperSchema = z.object({ revision: z.int().positive() });
/** Answer to `POST /api/writing/:id/images`. */
export const uploadedImageSchema = z.object({ file: z.string() });
