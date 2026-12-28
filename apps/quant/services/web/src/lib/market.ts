import type { MarketSource } from "@/lib/api/schemas";
import type { DateRange, IsoDate } from "@/lib/dates";

/** The dates a source has data for; an open-ended (live) source runs to today. */
export function coverageBounds(source: MarketSource, today: IsoDate): DateRange {
  return { start: source.coverage.start ?? "2000-01-01", end: source.coverage.end ?? today };
}
