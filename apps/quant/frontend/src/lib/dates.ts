import { z } from "zod";

// Calendar dates travel as ISO strings ("2025-06-20") and are handled in UTC, so a
// date never shifts by a day with the viewer's timezone.

export type IsoDate = string;

export type DateRange = { start: IsoDate; end: IsoDate };

const DAY_MS = 86_400_000;

export const isoDateSchema = z.iso.date();

export function toIsoDate(date: Date | number): IsoDate {
  return new Date(date).toISOString().slice(0, 10);
}

export function parseIsoDate(date: IsoDate): number {
  return Date.parse(`${date}T00:00:00Z`);
}

export function addDays(date: IsoDate, days: number): IsoDate {
  return toIsoDate(parseIsoDate(date) + days * DAY_MS);
}

export function daysBetween(start: IsoDate, end: IsoDate): number {
  return Math.round((parseIsoDate(end) - parseIsoDate(start)) / DAY_MS);
}

export function minDate(a: IsoDate, b: IsoDate): IsoDate {
  return a < b ? a : b;
}

export function maxDate(a: IsoDate, b: IsoDate): IsoDate {
  return a > b ? a : b;
}

/** A range of `days` ending at `end`, kept inside `bounds`. */
export function rangeEndingAt(end: IsoDate, days: number, bounds: DateRange): DateRange {
  return clampRange({ start: addDays(end, -days), end }, bounds);
}

/**
 * Fits `range` inside `bounds`, sliding it before shrinking it, so panning past an
 * edge keeps the duration instead of collapsing the window.
 */
export function clampRange(range: DateRange, bounds: DateRange): DateRange {
  const span = Math.min(daysBetween(range.start, range.end), daysBetween(bounds.start, bounds.end));
  if (range.start < bounds.start) return { start: bounds.start, end: addDays(bounds.start, span) };
  if (range.end > bounds.end) return { start: addDays(bounds.end, -span), end: bounds.end };
  return range;
}

/** Validates a user-chosen range against the data's bounds. */
export function dateRangeSchema(bounds: DateRange) {
  return z
    .object({ start: isoDateSchema, end: isoDateSchema })
    .refine((r) => r.start < r.end, { message: "Start must be before end", path: ["end"] })
    .refine((r) => r.start >= bounds.start, { message: `Data starts ${bounds.start}`, path: ["start"] })
    .refine((r) => r.end <= bounds.end, { message: `Data ends ${bounds.end}`, path: ["end"] });
}
