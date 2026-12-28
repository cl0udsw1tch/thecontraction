import { z } from "zod";

// Zod schemas for every backend response the frontend reads. Types are inferred from
// these rather than written by hand, so the two can't drift apart.

const isoDate = z.iso.date();
const isoDateTime = z.iso.datetime({ offset: true });

export const equationSchema = z.object({ label: z.string(), latex: z.string() });

export const jsonObjectSchema = z.record(z.string(), z.unknown());

export const algorithmSchema = z.object({
  key: z.string(),
  name: z.string(),
  description: z.string(),
  version: z.string(),
  analyzable: z.boolean(),
  equations: z.array(equationSchema),
  parameters_schema: jsonObjectSchema,
  defaults: jsonObjectSchema,
});
export type Algorithm = z.infer<typeof algorithmSchema>;
export const algorithmListSchema = z.array(algorithmSchema);

export const coverageSchema = z.object({
  underlyings: z.array(z.string()).nullable(),
  start: isoDate.nullable(),
  end: isoDate.nullable(),
  interval_seconds: z.number(),
  quotes: z.boolean(),
  greeks: z.boolean(),
});

export const marketSourceSchema = z.object({
  key: z.string(),
  name: z.string(),
  coverage: coverageSchema,
});
export type MarketSource = z.infer<typeof marketSourceSchema>;
export const marketSourceListSchema = z.array(marketSourceSchema);

export const priceBarSchema = z.object({
  time: isoDateTime,
  open: z.number(),
  high: z.number(),
  low: z.number(),
  close: z.number(),
  volume: z.number().nullable(),
});
export type PriceBar = z.infer<typeof priceBarSchema>;
export const priceBarListSchema = z.array(priceBarSchema);

export const rightSchema = z.enum(["call", "put"]);

export const contractSchema = z.object({
  symbol: z.string(),
  underlying: z.string(),
  expiry: isoDate,
  strike: z.number(),
  right: rightSchema,
});
export type Contract = z.infer<typeof contractSchema>;

export const contractListingSchema = z.object({
  contract: contractSchema,
  bid: z.number(),
  ask: z.number(),
  implied_volatility: z.number().nullable(),
  delta: z.number().nullable(),
});
export type ContractListing = z.infer<typeof contractListingSchema>;
export const contractListingListSchema = z.array(contractListingSchema);

export const trackedTickerSchema = z.object({
  symbol: z.string(),
  added_by_id: z.uuid().nullable(),
  added_at: isoDateTime,
});
export type TrackedTicker = z.infer<typeof trackedTickerSchema>;
export const trackedTickerListSchema = z.array(trackedTickerSchema);

export const paperLinkSchema = z.object({
  kind: z.string(),
  url: z.url(),
  note: z.string().nullable(),
  pdf_url: z.url().nullable(),
});
export type PaperLink = z.infer<typeof paperLinkSchema>;

export const paperCategorySchema = z.object({
  key: z.string(),
  name: z.string(),
  description: z.string().nullable(),
  position: z.number().int(),
});
export type PaperCategory = z.infer<typeof paperCategorySchema>;
export const paperCategoryListSchema = z.array(paperCategorySchema);

export const paperSchema = z.object({
  id: z.uuid(),
  title: z.string(),
  authors: z.array(z.string()),
  year: z.number().int(),
  kind: z.enum(["paper", "book"]),
  journal: z.string().nullable(),
  publisher: z.string().nullable(),
  edition: z.string().nullable(),
  covers: z.string().nullable(),
  free: z.boolean(),
  start_here: z.boolean(),
  fallback: z.string().nullable(),
  links: z.array(paperLinkSchema),
  category: z.string().nullable(),
  tags: z.array(z.string()),
  /** Markdown with $inline$ and $$display$$ LaTeX math. */
  summary: z.string().nullable(),
  summary_basis: z.enum(["paper", "secondary"]).nullable(),
  archived: z.boolean(),
  added_at: isoDateTime,
});
export type Paper = z.infer<typeof paperSchema>;
export const paperListSchema = z.array(paperSchema);

const estimateSchema = z.object({ mean: z.number(), std: z.number() });
export type Estimate = z.infer<typeof estimateSchema>;
const decisionSchema = z.enum(["buy", "sell", "hold"]);
export type Decision = z.infer<typeof decisionSchema>;

export const analysisSchema = z.object({
  algorithm: z.string(),
  fingerprint: z.string(),
  source: z.string(),
  contract: contractSchema,
  points: z.array(
    z.object({
      time: isoDateTime,
      price: z.number(),
      bid: z.number(),
      ask: z.number(),
      posterior: estimateSchema.nullable(),
      forecast: estimateSchema.nullable(),
      signal: decisionSchema.nullable(),
    }),
  ),
  prior_start: isoDateTime,
  prior_end: isoDateTime,
  current: isoDateTime,
  current_price: z.number(),
  forecast: z.array(
    z.object({ time: isoDateTime, steps_ahead: z.number().int(), estimate: estimateSchema }),
  ),
  map_estimate: z.number(),
  decision: decisionSchema,
  state: z.array(z.object({ variable: z.string(), estimate: estimateSchema })),
  variables: z.array(z.string()),
  notes: z.array(z.string()),
});
export type Analysis = z.infer<typeof analysisSchema>;

export const errorBodySchema = z.object({ detail: z.unknown() });
