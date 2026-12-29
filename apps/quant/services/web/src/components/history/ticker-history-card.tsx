"use client";

import { useState, useTransition } from "react";
import { untrackTicker } from "@/app/history/actions";
import { PriceHistoryChart } from "@/components/charts/price-history-chart";
import { RangeControls } from "@/components/charts/range-controls";
import { Button } from "@thecontraction/ui-components/button";
import { Card, CardContent, CardHeader } from "@thecontraction/ui-components/card";
import { Select } from "@thecontraction/ui-components/select";
import { Skeleton } from "@thecontraction/ui-components/skeleton";
import { Spinner } from "@thecontraction/ui-components/spinner";
import { Stat } from "@thecontraction/ui-components/stat";
import { underlyingBars } from "@/lib/api/endpoints";
import type { MarketSource } from "@/lib/api/schemas";
import { clampRange, rangeEndingAt, type DateRange } from "@/lib/dates";
import { formatNumber, formatPercent, formatSigned } from "@/lib/format";
import { useQuery } from "@/lib/hooks/use-query";
import { useToday } from "@/lib/hooks/use-today";
import { coverageBounds } from "@/lib/market";

const DEFAULT_RANGE_DAYS = 182;

type TickerHistoryCardProps = {
  ticker: string;
  /** Sources that have this ticker, preferred first. */
  sources: MarketSource[];
};

export function TickerHistoryCard({ ticker, sources }: TickerHistoryCardProps) {
  const [sourceKey, setSourceKey] = useState(sources[0]?.key);
  const [requestedRange, setRequestedRange] = useState<DateRange | null>(null);
  const [removing, startRemoving] = useTransition();
  const today = useToday();

  const source = sources.find((s) => s.key === sourceKey) ?? sources[0];
  const bounds = source ? coverageBounds(source, today) : null;
  const range = bounds && clampRange(requestedRange ?? rangeEndingAt(bounds.end, DEFAULT_RANGE_DAYS, bounds), bounds);

  const key = source && range ? `${source.key}|${ticker}|${range.start}|${range.end}` : null;
  const bars = useQuery(key, (signal) => underlyingBars(source!.key, ticker, range!, signal));
  const data = bars.data;

  const first = data?.[0];
  const last = data?.at(-1);
  const change = first && last ? last.close / first.close - 1 : null;

  return (
    <Card>
      <CardHeader className="gap-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <h2 className="font-mono text-lg font-medium tracking-tight">{ticker}</h2>
            {sources.length > 1 ? (
              <Select
                aria-label={`${ticker} data source`}
                value={source?.key}
                onChange={(event) => setSourceKey(event.target.value)}
                className="w-56"
              >
                {sources.map((s) => (
                  <option key={s.key} value={s.key}>
                    {s.name}
                  </option>
                ))}
              </Select>
            ) : (
              <span className="text-xs text-fg-subtle">{source?.name ?? "No source covers this ticker"}</span>
            )}
          </div>
          <Button
            variant="ghost"
            size="sm"
            loading={removing}
            onClick={() => startRemoving(() => untrackTicker(ticker))}
          >
            Untrack
          </Button>
        </div>
        {data && last && first && (
          <div className="flex flex-wrap gap-x-10 gap-y-4">
            <Stat
              label="Close"
              value={formatNumber(last.close)}
              delta={change === null ? undefined : `${formatSigned(last.close - first.close)} (${formatPercent(change)})`}
              trend={change === null ? "flat" : change > 0 ? "up" : change < 0 ? "down" : "flat"}
            />
            <Stat label="Range high" value={formatNumber(Math.max(...data.map((bar) => bar.high)))} />
            <Stat label="Range low" value={formatNumber(Math.min(...data.map((bar) => bar.low)))} />
          </div>
        )}
        {range && bounds && <RangeControls value={range} bounds={bounds} onChange={setRequestedRange} />}
      </CardHeader>
      <CardContent className="relative h-72">
        {bars.error ? (
          <p role="alert" className="flex h-full items-center justify-center text-sm text-negative">
            {bars.error.message}
          </p>
        ) : data ? (
          data.length ? (
            <PriceHistoryChart bars={data} />
          ) : (
            <p className="flex h-full items-center justify-center text-sm text-fg-subtle">No bars in this range.</p>
          )
        ) : source ? (
          <Skeleton className="h-full w-full" />
        ) : (
          <p className="flex h-full items-center justify-center text-sm text-fg-subtle">
            None of the data sources has {ticker}.
          </p>
        )}
        {bars.loading && data && <Spinner className="absolute top-2 right-5 text-fg-subtle" aria-label="Updating" />}
      </CardContent>
    </Card>
  );
}
