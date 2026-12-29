import { z } from "zod";

/** Unique within a paper. Also usable as an HTML id and in a LaTeX label. */
export const nodeIdSchema = z
  .string()
  .max(64)
  .regex(/^[A-Za-z0-9][A-Za-z0-9-]*$/, "Ids are letters, digits and hyphens");

/** Plain ordinary text, stored as typed: `%` or `&` is only escaped when LaTeX is written. TeX never goes here. */
export const textSchema = z.strictObject({
  type: z.literal("text"),
  text: z.string().min(1).regex(/^[^\r\n]*$/, "Text has no line breaks; start a new paragraph block instead"),
  bold: z.literal(true).optional(),
  italic: z.literal(true).optional(),
});

export const inlineMathSchema = z.strictObject({
  type: z.literal("inlineMath"),
  /** TeX without delimiters. */
  tex: z.string(),
});

/** Points at a node by id. What it reads as ("Theorem 2") is derived. The target may have been deleted: see `checkPaper`. */
export const referenceSchema = z.strictObject({
  type: z.literal("reference"),
  targetId: nodeIdSchema,
});

export const displayMathSchema = z.strictObject({
  type: z.literal("displayMath"),
  /** TeX without delimiters. */
  tex: z.string(),
});

/** Titles, names, captions and table cells. */
export const inlineSchema = z.discriminatedUnion("type", [textSchema, inlineMathSchema, referenceSchema]);
export type Inline = z.infer<typeof inlineSchema>;

/** Paragraphs and list items, which can also hold display maths. */
export const flowSchema = z.discriminatedUnion("type", [...inlineSchema.options, displayMathSchema]);
export type Flow = z.infer<typeof flowSchema>;
