"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { trackedTickerSchema } from "@/lib/api/schemas";
import { BackendError, backendFetch, backendRequest } from "@/lib/backend";

export type TrackTickerState = { error?: string; symbol?: string };

// Mirrors the backend's TrackRequest; validated here so a bad symbol never leaves the server.
const symbolSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z][A-Z.]{0,9}$/, "Use a ticker symbol like SPY or BRK.B");

export async function trackTicker(_: TrackTickerState, form: FormData): Promise<TrackTickerState> {
  const parsed = symbolSchema.safeParse(form.get("symbol") ?? "");
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  try {
    await backendFetch("/watchlist", trackedTickerSchema, {
      method: "POST",
      body: JSON.stringify({ symbol: parsed.data }),
    });
  } catch (error) {
    if (error instanceof BackendError) return { error: error.detail };
    throw error;
  }
  refresh();
  return { symbol: parsed.data };
}

export async function untrackTicker(symbol: string): Promise<void> {
  await backendRequest(`/watchlist/${encodeURIComponent(symbolSchema.parse(symbol))}`, { method: "DELETE" });
  refresh();
}
