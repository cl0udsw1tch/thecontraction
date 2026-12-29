"use client";

import type { ChartDataset, ChartOptions, Point } from "chart.js";
import { useMemo } from "react";
import { Line } from "react-chartjs-2";
import { Skeleton } from "@thecontraction/ui-components/skeleton";
import type { PriceBar } from "@/lib/api/schemas";
import { formatNumber } from "@/lib/format";
import { baseTimeSeriesOptions, useChartTheme } from "./theme";

/** Closing prices over the day's high–low band. */
export function PriceHistoryChart({ bars }: { bars: PriceBar[] }) {
  const theme = useChartTheme();

  const datasets = useMemo<ChartDataset<"line", Point[]>[] | null>(() => {
    if (!theme) return null;
    const x = bars.map((bar) => Date.parse(bar.time));
    const edge = { borderWidth: 0, pointRadius: 0, pointHoverRadius: 0 };
    return [
      { label: "", data: bars.map((bar, i) => ({ x: x[i], y: bar.high })), ...edge, fill: false },
      {
        label: "High / low",
        data: bars.map((bar, i) => ({ x: x[i], y: bar.low })),
        ...edge,
        fill: "-1",
        backgroundColor: theme.color("fg", 0.08),
      },
      {
        label: "Close",
        data: bars.map((bar, i) => ({ x: x[i], y: bar.close })),
        borderColor: theme.color("accent"),
        backgroundColor: theme.color("accent"),
        borderWidth: 1.5,
        pointRadius: 0,
        pointHoverRadius: 3,
      },
    ];
  }, [bars, theme]);

  const options = useMemo<ChartOptions<"line"> | null>(() => {
    if (!theme) return null;
    const base = baseTimeSeriesOptions(theme);
    return {
      ...base,
      plugins: {
        ...base.plugins,
        legend: {
          ...base.plugins?.legend,
          labels: { ...base.plugins?.legend?.labels, filter: (item) => item.text !== "" },
        },
        tooltip: {
          ...base.plugins?.tooltip,
          filter: (item) => item.dataset.label === "Close",
          callbacks: {
            label: (item) => {
              const bar = bars[item.dataIndex];
              return bar
                ? [
                    ` Close  ${formatNumber(bar.close)}`,
                    ` High   ${formatNumber(bar.high)}`,
                    ` Low    ${formatNumber(bar.low)}`,
                  ]
                : "";
            },
          },
        },
      },
    };
  }, [bars, theme]);

  if (!datasets || !options) return <Skeleton className="h-full w-full" />;
  return <Line data={{ datasets }} options={options} />;
}
