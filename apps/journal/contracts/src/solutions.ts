import { flowSchema } from "@thecontraction/paper-contracts";
import { z } from "zod";

export const DIFFICULTIES = ["Easy", "Medium", "Hard"] as const;
export const LANGUAGES = ["Python", "C++"] as const;
export type Language = (typeof LANGUAGES)[number];

const line = (max: number) => z.string().trim().max(max).regex(/^[^\r\n\0]*$/);
const topicsSchema = z
  .array(line(100).min(1))
  .max(20)
  .refine((topics) => new Set(topics).size === topics.length, "Topics must not repeat");

/** `POST /api/solutions` and `PUT /api/solutions/:id`. Readers see it at once. */
export const solutionInputSchema = z.strictObject({
  title: line(300).min(1),
  difficulty: z.enum(DIFFICULTIES),
  topics: topicsSchema,
  /** The problem on Leetcode. */
  url: z.url({ protocol: /^https?$/ }).max(500),
  /** The problem in one line. */
  description: line(500),
  /** A day, without a time: "2026-01-18". */
  solvedOn: z.iso.date(),
  /** Paragraphs. */
  explanation: z.array(z.array(flowSchema)).max(200),
  /** One or more, each language once. */
  code: z
    .array(z.strictObject({ language: z.enum(LANGUAGES), source: z.string().min(1).max(100_000).regex(/^[^\0]*$/) }))
    .min(1)
    .refine((code) => new Set(code.map(({ language }) => language)).size === code.length, "Each language can be there once"),
});
export type SolutionInput = z.infer<typeof solutionInputSchema>;

export const solutionListingSchema = z.object({
  slug: z.string(),
  title: z.string(),
  difficulty: z.enum(DIFFICULTIES),
  topics: z.array(z.string()),
  description: z.string(),
  /** A day, without a time: "2026-01-18". */
  solvedOn: z.iso.date(),
});
export type SolutionListing = z.infer<typeof solutionListingSchema>;

/** Answer to `GET /api/solutions`: latest first. */
export const solutionListSchema = z.object({ solutions: z.array(solutionListingSchema) });

/** Answer to `GET /api/solutions/:slug`, and to creating or changing one. */
export const solutionSchema = solutionListingSchema.extend({
  id: z.uuid(),
  url: z.string(),
  explanation: solutionInputSchema.shape.explanation,
  code: z.array(z.object({ language: z.enum(LANGUAGES), source: z.string() })),
});
export type Solution = z.infer<typeof solutionSchema>;
