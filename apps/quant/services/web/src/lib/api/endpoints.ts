import { z } from "zod";
import { isoDateSchema, type DateRange } from "@/lib/dates";
import { apiGet, apiSend } from "./client";
import { analysisSchema, contractListingListSchema, priceBarListSchema } from "./schemas";

// Typed, validated calls the browser makes. Paths are built here and nowhere else.

export const analysisRequestSchema = z
  .object({
    parameters: z.record(z.string(), z.unknown()),
    start: isoDateSchema,
    end: isoDateSchema,
    current: isoDateSchema.nullable(),
  })
  .refine((r) => r.start < r.end, { message: "Start must be before end", path: ["end"] })
  .refine((r) => r.current === null || (r.start <= r.current && r.current <= r.end), {
    message: "The current tick must be inside the chart range",
    path: ["current"],
  });
export type AnalysisRequest = z.infer<typeof analysisRequestSchema>;

const segment = encodeURIComponent;

export function analyze(strategy: string, request: AnalysisRequest, signal?: AbortSignal) {
  const { current, ...body } = analysisRequestSchema.parse(request);
  return apiSend(
    "POST",
    `/strategies/${segment(strategy)}/analysis`,
    current === null ? body : { ...body, current },
    analysisSchema,
    signal,
  );
}

export function underlyingBars(source: string, ticker: string, range: DateRange, signal?: AbortSignal) {
  const query = new URLSearchParams(range);
  return apiGet(`/market-history/${segment(source)}/tickers/${segment(ticker)}/bars?${query}`, priceBarListSchema, signal);
}

export function contractListings(source: string, ticker: string, asOf: string, signal?: AbortSignal) {
  const query = new URLSearchParams({ as_of: asOf });
  return apiGet(
    `/market-history/${segment(source)}/tickers/${segment(ticker)}/contracts?${query}`,
    contractListingListSchema,
    signal,
  );
}
