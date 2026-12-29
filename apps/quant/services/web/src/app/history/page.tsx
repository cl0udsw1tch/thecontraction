import type { Metadata } from "next";
import { Suspense } from "react";
import { TickerHistoryCard } from "@/components/history/ticker-history-card";
import { TrackTickerForm } from "@/components/history/track-ticker-form";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@thecontraction/ui-components/card";
import { Skeleton } from "@thecontraction/ui-components/skeleton";
import { marketSourceListSchema, trackedTickerListSchema, type MarketSource } from "@/lib/api/schemas";
import { backendFetch } from "@/lib/backend";

export const metadata: Metadata = { title: "History" };

export default function HistoryPage() {
  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-8 px-6 py-12">
      <PageHeader
        title="History"
        description="Price history of the tickers we track. Each chart has its own range: pick a preset, zoom, pan, or set exact dates."
        actions={<TrackTickerForm />}
      />
      <Suspense fallback={<Skeleton className="h-[30rem]" />}>
        <TrackedTickers />
      </Suspense>
    </div>
  );
}

async function TrackedTickers() {
  const [tracked, sources] = await Promise.all([
    backendFetch("/watchlist", trackedTickerListSchema),
    backendFetch("/market-history/sources", marketSourceListSchema),
  ]);

  if (tracked.length === 0) {
    return (
      <Card>
        <CardContent className="py-16 text-center text-sm text-fg-muted">
          No tickers tracked yet. Add one above.
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {tracked.map(({ symbol }) => (
        <TickerHistoryCard key={symbol} ticker={symbol} sources={sourcesFor(symbol, sources)} />
      ))}
    </div>
  );
}

/** Sources that have the ticker, real market data ahead of the synthetic mock. */
function sourcesFor(ticker: string, sources: MarketSource[]): MarketSource[] {
  return sources
    .filter((s) => s.coverage.underlyings === null || s.coverage.underlyings.includes(ticker))
    .sort((a, b) => Number(a.key === "mock") - Number(b.key === "mock"));
}
