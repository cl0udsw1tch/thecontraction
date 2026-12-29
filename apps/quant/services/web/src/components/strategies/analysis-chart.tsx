"use client";

import type { Chart as ChartJS, ChartDataset, ChartOptions, Point } from "chart.js";
import type { AnnotationOptions } from "chartjs-plugin-annotation";
import { useMemo, useRef, useState } from "react";
import { Line } from "react-chartjs-2";
import { baseTimeSeriesOptions, useChartTheme, type ChartTheme } from "@/components/charts/theme";
import { Skeleton } from "@thecontraction/ui-components/skeleton";
import type { Analysis } from "@/lib/api/schemas";
import { toIsoDate, type DateRange, type IsoDate } from "@/lib/dates";
import { formatNumber } from "@/lib/format";

type AnalysisChartProps = {
  analysis: Analysis;
  /** Drag across the chart: fit the prior on that window. */
  onSelectPriorWindow: (window: DateRange) => void;
  /** Click on the chart: make that bar the current tick. */
  onSelectCurrent: (date: IsoDate) => void;
};

const LABEL = {
  spread: "Bid / ask",
  premium: "Premium",
  posterior: "Posterior mean",
  forecast: "Forecast (MAP)",
  buy: "Buy",
  sell: "Sell",
} as const;

const DRAG_THRESHOLD_PX = 6;

export function AnalysisChart({ analysis, onSelectPriorWindow, onSelectCurrent }: AnalysisChartProps) {
  const theme = useChartTheme();
  const chartRef = useRef<ChartJS<"line">>(null);
  const [drag, setDrag] = useState<{ from: number; to: number; originPx: number } | null>(null);

  const times = useMemo(() => analysis.points.map((p) => Date.parse(p.time)), [analysis]);
  const datasets = useMemo(() => theme && buildDatasets(analysis, times, theme), [analysis, times, theme]);
  const options = useMemo(
    () => theme && buildOptions(analysis, times, theme, drag),
    [analysis, times, theme, drag],
  );

  if (!theme || !datasets || !options) return <Skeleton className="h-full w-full" />;

  /** The bar time nearest the pointer, or null outside the plot area. */
  const timeAt = (event: React.PointerEvent): number | null => {
    const chart = chartRef.current;
    if (!chart || times.length === 0) return null;
    const box = chart.canvas.getBoundingClientRect();
    const x = event.clientX - box.left;
    const y = event.clientY - box.top;
    const area = chart.chartArea;
    if (x < area.left || x > area.right || y < area.top || y > area.bottom) return null;
    return nearest(times, chart.scales.x.getValueForPixel(x) ?? 0);
  };

  return (
    <div
      className="relative h-full w-full cursor-crosshair touch-none select-none"
      onPointerDown={(event) => {
        const time = timeAt(event);
        if (time === null) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        setDrag({ from: time, to: time, originPx: event.clientX });
      }}
      onPointerMove={(event) => {
        if (!drag) return;
        const time = timeAt(event);
        if (time !== null && time !== drag.to) setDrag({ ...drag, to: time });
      }}
      onPointerUp={(event) => {
        if (!drag) return;
        setDrag(null);
        if (Math.abs(event.clientX - drag.originPx) < DRAG_THRESHOLD_PX) {
          onSelectCurrent(toIsoDate(drag.from));
        } else if (drag.from !== drag.to) {
          const [start, end] = [drag.from, drag.to].sort((a, b) => a - b);
          onSelectPriorWindow({ start: toIsoDate(start), end: toIsoDate(end) });
        }
      }}
      onPointerCancel={() => setDrag(null)}
    >
      <Line ref={chartRef} data={{ datasets }} options={options} />
    </div>
  );
}

function buildDatasets(analysis: Analysis, times: number[], theme: ChartTheme): ChartDataset<"line", Point[]>[] {
  const points = analysis.points.map((p, i) => ({ ...p, x: times[i] }));
  const filtered = points.filter((p) => p.posterior !== null);
  const posterior = filtered.map((p) => ({ x: p.x, mean: p.posterior!.mean, std: p.posterior!.std }));

  // The forecast fans out from the current tick's posterior.
  const currentTime = Date.parse(analysis.current);
  const anchor = posterior.find((p) => p.x === currentTime) ?? posterior.at(-1);
  const forecast = [
    ...(anchor ? [anchor] : []),
    ...analysis.forecast.map((f) => ({ x: Date.parse(f.time), mean: f.estimate.mean, std: f.estimate.std })),
  ];

  const line = (color: string, width = 1.5) => ({
    borderColor: color,
    backgroundColor: color,
    borderWidth: width,
    pointRadius: 0,
    pointHoverRadius: 3,
    tension: 0,
  });
  const bandEdge = { borderWidth: 0, pointRadius: 0, pointHoverRadius: 0, fill: false as const };
  const signals = (decision: "buy" | "sell") =>
    points.filter((p) => p.signal === decision).map((p) => ({ x: p.x, y: p.price }));

  return [
    { label: "", data: points.map((p) => ({ x: p.x, y: p.ask })), ...bandEdge },
    {
      label: LABEL.spread,
      data: points.map((p) => ({ x: p.x, y: p.bid })),
      ...bandEdge,
      fill: "-1",
      backgroundColor: theme.color("fg", 0.07),
    },
    { label: LABEL.premium, data: points.map((p) => ({ x: p.x, y: p.price })), ...line(theme.color("fg-muted")) },
    { label: "", data: posterior.map((p) => ({ x: p.x, y: p.mean + 2 * p.std })), ...bandEdge },
    {
      label: "",
      data: posterior.map((p) => ({ x: p.x, y: p.mean - 2 * p.std })),
      ...bandEdge,
      fill: "-1",
      backgroundColor: theme.color("accent", 0.16),
    },
    { label: LABEL.posterior, data: posterior.map((p) => ({ x: p.x, y: p.mean })), ...line(theme.color("accent"), 2) },
    { label: "", data: forecast.map((p) => ({ x: p.x, y: p.mean + 2 * p.std })), ...bandEdge },
    {
      label: "",
      data: forecast.map((p) => ({ x: p.x, y: p.mean - 2 * p.std })),
      ...bandEdge,
      fill: "-1",
      backgroundColor: theme.color("warning", 0.12),
    },
    {
      label: LABEL.forecast,
      data: forecast.map((p) => ({ x: p.x, y: p.mean })),
      ...line(theme.color("warning"), 1.5),
      borderDash: [4, 3],
      pointRadius: forecast.map((_, i) => (i === 0 ? 0 : 3)),
    },
    {
      label: LABEL.buy,
      data: signals("buy"),
      showLine: false,
      pointStyle: "triangle",
      pointRadius: 4,
      backgroundColor: theme.color("positive"),
      borderColor: theme.color("positive"),
    },
    {
      label: LABEL.sell,
      data: signals("sell"),
      showLine: false,
      pointStyle: "triangle",
      pointRotation: 180,
      pointRadius: 4,
      backgroundColor: theme.color("negative"),
      borderColor: theme.color("negative"),
    },
  ];
}

function buildOptions(
  analysis: Analysis,
  times: number[],
  theme: ChartTheme,
  drag: { from: number; to: number } | null,
): ChartOptions<"line"> {
  const base = baseTimeSeriesOptions(theme);
  const stds = new Map<string, Map<number, number>>([
    [LABEL.posterior, new Map(analysis.points.flatMap((p, i) => (p.posterior ? [[times[i], p.posterior.std]] : [])))],
    [LABEL.forecast, new Map(analysis.forecast.map((f) => [Date.parse(f.time), f.estimate.std]))],
  ]);

  const annotations: Record<string, AnnotationOptions> = {
    prior: {
      type: "box",
      xMin: Date.parse(analysis.prior_start),
      xMax: Date.parse(analysis.prior_end),
      backgroundColor: theme.color("accent", 0.05),
      borderColor: theme.color("accent", 0.35),
      borderWidth: 1,
      borderDash: [3, 3],
      label: {
        display: true,
        content: "Prior window",
        position: { x: "start", y: "start" },
        color: theme.color("accent"),
        font: { family: theme.monoFont, size: 10 },
      },
    },
    current: {
      type: "line",
      xMin: Date.parse(analysis.current),
      xMax: Date.parse(analysis.current),
      borderColor: theme.color("fg", 0.55),
      borderWidth: 1,
      label: {
        display: true,
        content: "Current",
        position: "start",
        backgroundColor: theme.color("surface-2"),
        color: theme.color("fg"),
        font: { family: theme.monoFont, size: 10 },
        padding: { x: 5, y: 3 },
      },
    },
  };
  if (drag && drag.from !== drag.to) {
    annotations.selection = {
      type: "box",
      xMin: Math.min(drag.from, drag.to),
      xMax: Math.max(drag.from, drag.to),
      backgroundColor: theme.color("accent", 0.12),
      borderColor: theme.color("accent", 0.6),
      borderWidth: 1,
    };
  }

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
        filter: (item) => item.dataset.label !== "",
        callbacks: {
          label: (item) => {
            const label = item.dataset.label ?? "";
            const std = stds.get(label)?.get(item.parsed.x ?? NaN);
            const value = formatNumber(item.parsed.y ?? NaN);
            return std === undefined ? ` ${label}  ${value}` : ` ${label}  ${value} ± ${formatNumber(std)}`;
          },
        },
      },
      annotation: { annotations },
    },
  };
}

function nearest(sorted: number[], target: number): number {
  let low = 0;
  let high = sorted.length - 1;
  while (low < high) {
    const mid = (low + high) >> 1;
    if (sorted[mid] < target) low = mid + 1;
    else high = mid;
  }
  const before = sorted[Math.max(0, low - 1)];
  return Math.abs(before - target) < Math.abs(sorted[low] - target) ? before : sorted[low];
}
