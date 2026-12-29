import { z } from "zod";
import { flowSchema, inlineSchema, nodeIdSchema, type Inline } from "./text.js";

const trimmed = (max: number) =>
  z
    .string()
    .min(1)
    .max(max)
    .refine((value) => value === value.trim(), "Must not start or end with spaces");

/** Read by the app that imports the editor. The editor stores tags and returns them unchanged, and gives them no meaning. */
export const tagsSchema = z
  .array(trimmed(100))
  .refine((tags) => new Set(tags).size === tags.length, "Tags must not repeat");

/** What every node in the tree has. */
const node = { id: nodeIdSchema, tags: tagsSchema };

/** Names a file the importing app stores: a relative path with forward slashes and no `.`, `..` or empty segments. */
export const figureFileSchema = z
  .string()
  .min(1)
  .max(500)
  .refine(
    (value) => !value.includes("\\") && value.split("/").every((part) => part !== "" && part !== "." && part !== ".."),
    "Must be a relative path without '.', '..' or empty segments",
  );

/** Blocks that can sit in a section or inside a statement. */
export const contentBlockSchema = z.discriminatedUnion("type", [
  z.strictObject({ ...node, type: z.literal("paragraph"), content: z.array(flowSchema) }),
  z.strictObject({ ...node, type: z.literal("list"), ordered: z.boolean(), items: z.array(z.array(flowSchema)) }),
  z.strictObject({ ...node, type: z.literal("equation"), tex: z.string(), numbered: z.boolean() }),
  z.strictObject({
    ...node,
    type: z.literal("figure"),
    /** Null until an image is chosen. */
    file: figureFileSchema.nullable(),
    /** Percentage of the text width. */
    width: z.number().min(10).max(100),
    caption: z.array(inlineSchema),
  }),
  z.strictObject({
    ...node,
    type: z.literal("table"),
    caption: z.array(inlineSchema),
    /** Rows of cells; the first row is the header. */
    rows: z
      .array(z.array(z.array(inlineSchema)).min(1))
      .min(1)
      .refine((rows) => rows.every((row) => row.length === rows[0]?.length), "Every row needs the same number of cells"),
  }),
  z.strictObject({ ...node, type: z.literal("rawTex"), tex: z.string() }),
]);
export type ContentBlock = z.infer<typeof contentBlockSchema>;

export const statementTypeSchema = z.enum([
  "definition",
  "theorem",
  "lemma",
  "proposition",
  "corollary",
  "proof",
  "example",
  "remark",
]);
export type StatementType = z.infer<typeof statementTypeSchema>;

/** A definition, theorem, proof and so on. It holds blocks, but never another statement. */
export const statementSchema = z.strictObject({
  ...node,
  type: statementTypeSchema,
  name: z.array(inlineSchema),
  blocks: z.array(contentBlockSchema),
});
export type Statement = z.infer<typeof statementSchema>;

export const blockSchema = z.discriminatedUnion("type", [...contentBlockSchema.options, statementSchema]);
export type Block = z.infer<typeof blockSchema>;

/**
 * A section, subsection or subsubsection: which one is its depth in the tree, never stored (see `SectionLevel`).
 * Its own blocks always come before its subsections.
 */
export interface Section {
  id: string;
  tags: string[];
  type: "section";
  title: Inline[];
  numbered: boolean;
  blocks: Block[];
  sections: Section[];
}

const sectionHolding = (sections: z.ZodType<Section[]>): z.ZodType<Section> =>
  z.strictObject({
    ...node,
    type: z.literal("section"),
    title: z.array(inlineSchema),
    numbered: z.boolean(),
    blocks: z.array(blockSchema),
    sections,
  });

const subsubsectionSchema = sectionHolding(z.array(z.never("Sections go at most three levels deep")));
const subsectionSchema = sectionHolding(z.array(subsubsectionSchema));
/** A top-level section with everything in it. */
export const sectionSchema = sectionHolding(z.array(subsectionSchema));

export const SCHEMA_VERSION = 1;

/**
 * The document format of a paper. Numbers, reference texts, pages and editor state are derived or live elsewhere;
 * they are not part of it. Any change to the shape needs a new `schemaVersion` and an upgrade from the old one.
 */
export const paperSchema = z
  .strictObject({
    ...node,
    schemaVersion: z.literal(SCHEMA_VERSION),
    title: z.array(inlineSchema),
    authors: z.array(trimmed(200)),
    /** Anything before the first section. */
    blocks: z.array(blockSchema),
    sections: z.array(sectionSchema).min(1, "A paper has at least one section"),
  })
  .superRefine((paper, context) => {
    const seen = new Set([paper.id]);
    const check = (id: string, path: (string | number)[]) => {
      if (seen.has(id)) context.addIssue({ code: "custom", message: `Duplicate id "${id}"`, path: [...path, "id"] });
      seen.add(id);
    };
    const checkBlocks = (blocks: Block[], path: (string | number)[]) =>
      blocks.forEach((block, index) => {
        const here = [...path, "blocks", index];
        check(block.id, here);
        if ("blocks" in block) checkBlocks(block.blocks, here);
      });
    const checkSections = (sections: Section[], path: (string | number)[]) =>
      sections.forEach((section, index) => {
        const here = [...path, "sections", index];
        check(section.id, here);
        checkBlocks(section.blocks, here);
        checkSections(section.sections, here);
      });
    checkBlocks(paper.blocks, []);
    checkSections(paper.sections, []);
  });
export type Paper = z.infer<typeof paperSchema>;
