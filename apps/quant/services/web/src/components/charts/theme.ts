"use client";

import {
  CategoryScale,
  Chart,
  Filler,
  Legend,
  LinearScale,
  LineController,
  LineElement,
  PointElement,
  ScatterController,
  TimeScale,
  Tooltip,
  type ChartOptions,
} from "chart.js";
import annotationPlugin from "chartjs-plugin-annotation";
import "chartjs-adapter-date-fns";
import { useSyncExternalStore } from "react";

Chart.register(
  CategoryScale,
  Filler,
  Legend,
  LinearScale,
  LineController,
  LineElement,
  PointElement,
  ScatterController,
  TimeScale,
  Tooltip,
  annotationPlugin,
);

// Chart.js draws on a canvas, which can't read CSS variables, and its color helpers
// can't parse oklch. So the design tokens are resolved to RGB once, in the browser,
// by painting each onto a 1×1 canvas and reading the pixel back.

const TOKENS = [
  "bg",
  "surface",
  "surface-2",
  "border",
  "border-strong",
  "fg",
  "fg-muted",
  "fg-subtle",
  "accent",
  "positive",
  "negative",
  "warning",
] as const;
type Token = (typeof TOKENS)[number];

export type ChartTheme = {
  /** A token as an rgba() string Chart.js understands. */
  color: (token: Token, alpha?: number) => string;
  monoFont: string;
};

let theme: ChartTheme | null = null;

function readTheme(): ChartTheme {
  const root = getComputedStyle(document.documentElement);
  const context = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  const rgb = Object.fromEntries(
    TOKENS.map((token) => {
      if (!context) return [token, [128, 128, 128]];
      context.clearRect(0, 0, 1, 1);
      context.fillStyle = root.getPropertyValue(`--color-${token}`).trim();
      context.fillRect(0, 0, 1, 1);
      const [r, g, b] = context.getImageData(0, 0, 1, 1).data;
      return [token, [r, g, b]];
    }),
  ) as Record<Token, [number, number, number]>;

  const monoFont = root.getPropertyValue("--font-mono").trim() || "ui-monospace, monospace";
  Chart.defaults.font.family = monoFont;
  Chart.defaults.font.size = 11;
  Chart.defaults.color = `rgb(${rgb["fg-subtle"].join(", ")})`;

  return {
    color: (token, alpha = 1) => `rgba(${rgb[token].join(", ")}, ${alpha})`,
    monoFont,
  };
}

const subscribe = () => () => {};

/** The resolved theme, or null during server rendering. */
export function useChartTheme(): ChartTheme | null {
  return useSyncExternalStore(
    subscribe,
    () => (theme ??= readTheme()),
    () => null,
  );
}

/** Options shared by every time-series chart: dark grid, mono ticks, crosshair tooltips. */
export function baseTimeSeriesOptions(theme: ChartTheme): ChartOptions<"line"> {
  return {
    responsive: true,
    maintainAspectRatio: false,
    animation: false,
    parsing: false,
    normalized: true,
    interaction: { mode: "nearest", axis: "x", intersect: false },
    scales: {
      x: {
        type: "time",
        time: { tooltipFormat: "MMM d, yyyy" },
        grid: { color: theme.color("border", 0.6) },
        border: { color: theme.color("border") },
        ticks: { maxRotation: 0, autoSkipPadding: 24 },
      },
      y: {
        position: "right",
        grid: { color: theme.color("border", 0.6) },
        border: { display: false },
        ticks: { padding: 8 },
      },
    },
    plugins: {
      legend: {
        position: "top",
        align: "start",
        labels: { boxWidth: 10, boxHeight: 10, useBorderRadius: true, borderRadius: 2, color: theme.color("fg-muted") },
      },
      tooltip: {
        backgroundColor: theme.color("surface-2", 0.96),
        borderColor: theme.color("border-strong"),
        borderWidth: 1,
        titleColor: theme.color("fg"),
        bodyColor: theme.color("fg-muted"),
        padding: 10,
        boxPadding: 4,
        cornerRadius: 6,
        titleFont: { family: theme.monoFont, weight: 500 },
        bodyFont: { family: theme.monoFont },
      },
    },
  };
}
