import { flowSchema, inlineSchema, paperSchema } from "@thecontraction/paper-contracts";
import { z } from "zod";

/** What stands beside an article in the list: a formula, or an image with its address under `/api`. */
export const coverSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("formula"), tex: z.string() }),
  z.object({ type: z.literal("image"), url: z.string() }),
]);
export type Cover = z.infer<typeof coverSchema>;

/** A published article as the list shows it. */
export const articleListingSchema = z.object({
  slug: z.string(),
  title: z.array(inlineSchema),
  tags: z.array(z.string()),
  /** What the author wrote for the list, or else how the article begins. */
  summary: z.array(flowSchema),
  cover: coverSchema.nullable(),
  publishedAt: z.iso.datetime(),
});
export type ArticleListing = z.infer<typeof articleListingSchema>;

/** Answer to `GET /api/articles` and `GET /api/articles?q=`: newest first. */
export const articleListSchema = z.object({ articles: z.array(articleListingSchema) });

/** Answer to `GET /api/articles/:slug`. An article is a paper, or a PDF kept with an image of each page. */
export const articleSchema = articleListingSchema.extend({
  id: z.uuid(),
  content: z.discriminatedUnion("type", [
    z.object({ type: z.literal("paper"), paper: paperSchema }),
    z.object({ type: z.literal("pdf"), pages: z.int().positive() }),
  ]),
});
export type Article = z.infer<typeof articleSchema>;

/** Where the files of a PDF article are, after its address. */
export const PDF_FILE = "paper.pdf";
export const pageFile = (page: number) => `page-${String(page).padStart(2, "0")}.jpg`;
