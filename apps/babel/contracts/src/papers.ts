import { inlineSchema, paperSchema, tagsSchema } from "@thecontraction/paper-contracts";
import { z } from "zod";
import { folderNameSchema } from "./folders.js";

/** A paper as the library lists it. */
export const paperListingSchema = z.object({
  id: z.uuid(),
  title: z.array(inlineSchema),
  authors: z.array(z.string()),
  tags: z.array(z.string()),
  folderId: z.uuid().nullable(),
  inJournal: z.boolean(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});
export type PaperListing = z.infer<typeof paperListingSchema>;

/** Answer to `GET /api/papers`: newest change first. */
export const paperListSchema = z.object({ papers: z.array(paperListingSchema) });

/** `POST /api/papers`. The title is plain text; maths is added to it in the editor. */
export const createPaperSchema = z.strictObject({
  title: z.string().trim().max(1000).regex(/^[^\r\n]*$/),
  authors: paperSchema.shape.authors,
  tags: tagsSchema,
  /** One that exists, or the name of one at the top level, which is made when there is none. */
  folder: z.union([z.strictObject({ id: z.uuid() }), z.strictObject({ name: folderNameSchema })]).nullable(),
  inJournal: z.boolean(),
});
export type CreatePaper = z.infer<typeof createPaperSchema>;

export const createdPaperSchema = z.object({ id: z.uuid() });

/** `PATCH /api/papers/:id`: what babel keeps about a paper. What is in the paper is changed by saving it. */
export const changePaperSchema = z.strictObject({
  folderId: z.uuid().nullable().optional(),
  inJournal: z.boolean().optional(),
});
export type ChangePaper = z.infer<typeof changePaperSchema>;

/** Answer to `GET /api/papers/:id`, as the paper editor gives it. */
export const openedPaperSchema = z.object({ id: z.uuid(), revision: z.int().positive(), paper: paperSchema });

/** Answer to `PUT /api/papers/:id` `{ revision, paper }`. 409 when `revision` is no longer the current one. */
export const savedPaperSchema = z.object({ revision: z.int().positive() });

/** Answer to `POST /api/papers/:id/images`. */
export const uploadedImageSchema = z.object({ file: z.string() });
