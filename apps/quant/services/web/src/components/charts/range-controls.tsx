"use client";

import { useState } from "react";
import { Button } from "@thecontraction/ui-components/button";
import { Input } from "@thecontraction/ui-components/input";
import { SegmentedControl } from "@thecontraction/ui-components/segmented-control";
import { cn } from "@/lib/cn";
import { addDays, clampRange, dateRangeSchema, daysBetween, rangeEndingAt, type DateRange } from "@/lib/dates";

const PRESETS = [
  { value: "1M", label: "1M", days: 30 },
  { value: "3M", label: "3M", days: 91 },
  { value: "6M", label: "6M", days: 182 },
  { value: "1Y", label: "1Y", days: 365 },
  { value: "2Y", label: "2Y", days: 730 },
  { value: "All", label: "All", days: Infinity },
] as const;
type Preset = (typeof PRESETS)[number]["value"];

const MIN_DAYS = 7;

type RangeControlsProps = {
  value: DateRange;
  /** Where data exists; every range is kept inside it. */
  bounds: DateRange;
  onChange: (range: DateRange) => void;
  className?: string;
};

/** Duration presets, zoom (expand/shrink around the centre), pan, and exact start/end dates. */
export function RangeControls({ value, bounds, onChange, className }: RangeControlsProps) {
  const span = daysBetween(value.start, value.end);
  const totalSpan = daysBetween(bounds.start, bounds.end);
  const preset = PRESETS.find((p) => (p.days === Infinity ? span === totalSpan : p.days === span))?.value ?? null;

  const selectPreset = (choice: Preset) => {
    const days = PRESETS.find((p) => p.value === choice)?.days ?? totalSpan;
    onChange(days === Infinity ? bounds : rangeEndingAt(value.end, days, bounds));
  };

  const zoom = (factor: number) => {
    const next = Math.max(MIN_DAYS, Math.round(span * factor));
    const start = addDays(value.start, Math.round((span - next) / 2));
    onChange(clampRange({ start, end: addDays(start, next) }, bounds));
  };

  const pan = (direction: -1 | 1) => {
    const shift = Math.max(1, Math.round(span / 2)) * direction;
    onChange(clampRange({ start: addDays(value.start, shift), end: addDays(value.end, shift) }, bounds));
  };

  return (
    <div className={cn("flex flex-wrap items-center gap-2", className)}>
      <SegmentedControl
        aria-label="Range preset"
        size="sm"
        options={PRESETS.filter((p) => p.days === Infinity || p.days < totalSpan)}
        value={preset}
        onChange={selectPreset}
      />
      <div className="flex items-center gap-0.5">
        <Button variant="ghost" size="sm" aria-label="Earlier" disabled={value.start <= bounds.start} onClick={() => pan(-1)}>
          <Chevron direction="left" />
        </Button>
        <Button variant="ghost" size="sm" aria-label="Shrink range" disabled={span <= MIN_DAYS} onClick={() => zoom(0.5)}>
          <ZoomIcon zoomIn />
        </Button>
        <Button variant="ghost" size="sm" aria-label="Expand range" disabled={span >= totalSpan} onClick={() => zoom(2)}>
          <ZoomIcon />
        </Button>
        <Button variant="ghost" size="sm" aria-label="Later" disabled={value.end >= bounds.end} onClick={() => pan(1)}>
          <Chevron direction="right" />
        </Button>
      </div>
      <DateRangeInputs value={value} bounds={bounds} onChange={onChange} />
    </div>
  );
}

/** Start/end inputs: the draft is shown as typed, and applied only once it validates. */
function DateRangeInputs({ value, bounds, onChange }: Omit<RangeControlsProps, "className">) {
  const [draft, setDraft] = useState(value);
  const [synced, setSynced] = useState(value);
  if (synced.start !== value.start || synced.end !== value.end) {
    // The range changed from outside (a preset, zoom, pan): show it.
    setSynced(value);
    setDraft(value);
  }

  const result = dateRangeSchema(bounds).safeParse(draft);
  const errors = result.success ? {} : Object.fromEntries(result.error.issues.map((i) => [i.path[0], i.message]));

  const edit = (field: keyof DateRange, date: string) => {
    const next = { ...draft, [field]: date };
    setDraft(next);
    if (dateRangeSchema(bounds).safeParse(next).success) {
      setSynced(next);
      onChange(next);
    }
  };

  return (
    <div className="flex items-center gap-1.5">
      {(["start", "end"] as const).map((field, index) => (
        <div key={field} className="contents">
          {index === 1 && <span className="text-xs text-fg-subtle">→</span>}
          <Input
            type="date"
            aria-label={field === "start" ? "Start date" : "End date"}
            aria-invalid={errors[field] ? true : undefined}
            title={errors[field]}
            min={bounds.start}
            max={bounds.end}
            value={draft[field]}
            onChange={(event) => edit(field, event.target.value)}
            className="h-7 w-[8.5rem] px-2 font-mono text-xs [color-scheme:dark]"
          />
        </div>
      ))}
    </div>
  );
}

function Chevron({ direction }: { direction: "left" | "right" }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden>
      <path
        d={direction === "left" ? "m10 4-4 4 4 4" : "m6 4 4 4-4 4"}
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ZoomIcon({ zoomIn = false }: { zoomIn?: boolean }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden>
      <circle cx="7" cy="7" r="4.25" stroke="currentColor" strokeWidth="1.5" />
      <path d="m10.5 10.5 3 3M5 7h4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      {zoomIn && <path d="M7 5v4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />}
    </svg>
  );
}
