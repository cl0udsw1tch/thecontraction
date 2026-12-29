"use client";

import { useMemo, useState } from "react";
import { RangeControls } from "@/components/charts/range-controls";
import { Badge } from "@thecontraction/ui-components/badge";
import { Button } from "@thecontraction/ui-components/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@thecontraction/ui-components/card";
import { Field } from "@thecontraction/ui-components/field";
import { SegmentedControl } from "@thecontraction/ui-components/segmented-control";
import { Select } from "@thecontraction/ui-components/select";
import { Skeleton } from "@thecontraction/ui-components/skeleton";
import { Spinner } from "@thecontraction/ui-components/spinner";
import { analyze, type AnalysisRequest } from "@/lib/api/endpoints";
import type { Strategy, MarketSource } from "@/lib/api/schemas";
import { parseOccSymbol } from "@/lib/contracts";
import { addDays, clampRange, minDate, rangeEndingAt, type DateRange, type IsoDate } from "@/lib/dates";
import { formatContract, formatDate } from "@/lib/format";
import { useDebouncedValue } from "@/lib/hooks/use-debounced-value";
import { useQuery } from "@/lib/hooks/use-query";
import { useToday } from "@/lib/hooks/use-today";
import { coverageBounds } from "@/lib/market";
import {
  describeParameters,
  getAt,
  issuesByPath,
  parametersValidator,
  setAt,
  type JsonObject,
} from "@/lib/parameters";
import { AnalysisChart } from "./analysis-chart";
import { AnalysisReadout } from "./analysis-readout";
import { ContractPicker } from "./contract-picker";
import { ParametersForm, type Widgets } from "./parameters-form";

// Parameter paths the workbench gives richer controls. They are conventions shared by
// the Bayesia strategys rather than requirements: a strategy without one of them
// simply gets the generated control, or none.
const PATH = {
  underlying: ["underlying"],
  contract: ["instrument", "contract"],
  source: ["data", "source"],
  horizon: ["forecast", "horizon_steps"],
  weekdays: ["schedule", "weekdays"],
  priorStart: ["prior", "start"],
  priorEnd: ["prior", "end"],
};

const DEFAULT_RANGE_DAYS = 120;
// The default view stops short of expiry: on the last days a one-bar forecast already
// lands on the payoff, which says little about the model.
const DEFAULT_DAYS_BEFORE_EXPIRY = 14;
const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

type AnalysisWorkbenchProps = {
  strategy: Strategy;
  sources: MarketSource[];
};

/**
 * Configure a strategy and watch it run over a contract's history: the chart, the
 * decision at the current tick, and the parameters, all re-run as they change.
 */
export function AnalysisWorkbench({ strategy, sources }: AnalysisWorkbenchProps) {
  const sections = useMemo(() => describeParameters(strategy.parameters_schema), [strategy]);
  const validator = useMemo(() => parametersValidator(strategy.parameters_schema), [strategy]);

  const [parameters, setParameters] = useState<JsonObject>(strategy.defaults);
  const [requestedRange, setRequestedRange] = useState<DateRange | null>(null);
  const [requestedCurrent, setRequestedCurrent] = useState<IsoDate | null>(null);
  const today = useToday();

  const update = (path: string[], value: unknown) => setParameters((p) => setAt(p, path, value));

  const validation = validator.safeParse(parameters);
  const errors = issuesByPath(validation.error);

  const source = sources.find((s) => s.key === getAt(parameters, PATH.source)) ?? sources[0];
  const symbol = String(getAt(parameters, PATH.contract) ?? "");
  const contract = parseOccSymbol(symbol);

  // Charts never extend past the data, nor past the contract's expiry.
  const coverage = source ? coverageBounds(source, today) : { start: "2000-01-01", end: today };
  const bounds: DateRange = { start: coverage.start, end: minDate(coverage.end, contract?.expiry ?? coverage.end) };
  const defaultEnd = contract ? minDate(bounds.end, addDays(contract.expiry, -DEFAULT_DAYS_BEFORE_EXPIRY)) : bounds.end;
  const range = clampRange(requestedRange ?? rangeEndingAt(defaultEnd, DEFAULT_RANGE_DAYS, bounds), bounds);
  const current =
    requestedCurrent && range.start <= requestedCurrent && requestedCurrent <= range.end ? requestedCurrent : null;

  const request: AnalysisRequest = { parameters, start: range.start, end: range.end, current };
  const requestKey = useDebouncedValue(validation.success ? JSON.stringify(request) : null, 300);
  const result = useQuery(requestKey, (signal) => analyze(strategy.key, JSON.parse(requestKey!), signal));
  const analysis = result.data;

  const priorStart = getAt(parameters, PATH.priorStart);
  const priorEnd = getAt(parameters, PATH.priorEnd);
  const explicitPrior = typeof priorStart === "string" && typeof priorEnd === "string";

  const widgets: Widgets = {
    [PATH.underlying.join(".")]: null,
    [PATH.contract.join(".")]: ({ id, error }) => (
      <ContractPicker
        id={id}
        source={source}
        symbol={symbol}
        asOf={range.start}
        error={error ?? errors[PATH.underlying.join(".")]}
        onChange={(picked) =>
          setParameters((p) => {
            const next = setAt(p, PATH.contract, picked.symbol);
            return PATH.underlying[0] in p ? setAt(next, PATH.underlying, picked.underlying) : next;
          })
        }
      />
    ),
    [PATH.source.join(".")]: ({ id, field, value, error, onChange }) => (
      <Field label={field.label} htmlFor={id} error={error}>
        <Select id={id} value={String(value ?? "")} onChange={(event) => onChange(event.target.value)}>
          {sources.map((s) => (
            <option key={s.key} value={s.key}>
              {s.name}
            </option>
          ))}
        </Select>
      </Field>
    ),
    [PATH.horizon.join(".")]: ({ id, field, value, error, onChange }) => (
      <Field label={`${field.label} (bars ahead)`} htmlFor={id} error={error}>
        <SegmentedControl
          aria-label={field.label}
          options={[1, 2, 3].map((n) => ({ value: String(n), label: `t+${n}` }))}
          value={String(value)}
          onChange={(steps) => onChange(Number(steps))}
          className="self-start"
        />
      </Field>
    ),
    [PATH.weekdays.join(".")]: ({ id, field, value, error, onChange }) => {
      const days = Array.isArray(value) ? value : [];
      return (
        <Field label={field.label} htmlFor={id} error={error}>
          <div id={id} className="flex flex-wrap gap-1">
            {WEEKDAYS.map((day, index) => {
              const on = days.includes(index);
              return (
                <button
                  key={day}
                  type="button"
                  aria-pressed={on}
                  onClick={() => onChange(on ? days.filter((d) => d !== index) : [...days, index].sort())}
                  className={
                    on
                      ? "h-7 cursor-pointer rounded-md border border-accent/40 bg-accent/15 px-2 font-mono text-[11px] text-accent"
                      : "h-7 cursor-pointer rounded-md border border-border px-2 font-mono text-[11px] text-fg-subtle hover:text-fg"
                  }
                >
                  {day}
                </button>
              );
            })}
          </div>
        </Field>
      );
    },
  };

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <div className="flex min-w-0 flex-col gap-6">
        <Card>
          <CardHeader className="flex-row flex-wrap items-center justify-between gap-3">
            <div className="flex flex-col gap-1">
              <CardTitle className="font-mono">{contract ? formatContract(contract) : symbol || "No contract"}</CardTitle>
              <p className="text-xs text-fg-subtle">{source?.name}</p>
            </div>
            <RangeControls value={range} bounds={bounds} onChange={setRequestedRange} />
          </CardHeader>
          <CardContent className="relative h-[26rem]">
            {analysis ? (
              <AnalysisChart
                analysis={analysis}
                onSelectCurrent={setRequestedCurrent}
                onSelectPriorWindow={(window) =>
                  setParameters((p) => setAt(setAt(p, PATH.priorStart, window.start), PATH.priorEnd, window.end))
                }
              />
            ) : result.error ? null : (
              <Skeleton className="h-full w-full" />
            )}
            {result.loading && analysis && (
              <Spinner className="absolute top-3 right-5 text-fg-subtle" aria-label="Updating" />
            )}
            {result.error && (
              <div
                role="alert"
                className={
                  analysis
                    ? "absolute inset-x-5 bottom-5 rounded-md border border-negative/30 bg-surface/95 p-3"
                    : "flex h-full flex-col justify-center gap-2"
                }
              >
                <p className="text-sm font-medium text-negative">Analysis failed</p>
                <pre className="font-mono text-xs whitespace-pre-wrap text-fg-muted">{result.error.message}</pre>
              </div>
            )}
          </CardContent>
          <CardFooter className="flex-wrap justify-between gap-x-4 gap-y-2 text-xs text-fg-subtle">
            <span>Drag across the chart to set the prior window · click a bar to make it the current tick</span>
            <div className="flex flex-wrap items-center gap-2">
              {explicitPrior && (
                <Chip onClear={() => setParameters((p) => setAt(setAt(p, PATH.priorStart, null), PATH.priorEnd, null))}>
                  Prior {formatDate(priorStart)} → {formatDate(priorEnd)}
                </Chip>
              )}
              {current && <Chip onClear={() => setRequestedCurrent(null)}>Current {formatDate(current)}</Chip>}
            </div>
          </CardFooter>
        </Card>

        <Card>
          <CardContent>
            {analysis ? <AnalysisReadout analysis={analysis} /> : <Skeleton className="h-28 w-full" />}
          </CardContent>
          {analysis && (
            <CardFooter className="justify-between gap-3 font-mono text-xs text-fg-subtle">
              <span>
                {strategy.key} v{strategy.version} · {analysis.variables.length ? analysis.variables.join(" + ") : "premium"}
              </span>
              <span className="truncate" title={analysis.fingerprint}>
                fingerprint {analysis.fingerprint.slice(0, 16)}
              </span>
            </CardFooter>
          )}
        </Card>
      </div>

      <Card className="lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto">
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle>Configuration</CardTitle>
          <div className="flex items-center gap-2">
            {!validation.success && <Badge variant="negative">Invalid</Badge>}
            <Button variant="ghost" size="sm" onClick={() => setParameters(strategy.defaults)}>
              Reset
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <ParametersForm
            sections={sections}
            value={parameters}
            errors={errors}
            onChange={update}
            widgets={widgets}
          />
        </CardContent>
      </Card>
    </div>
  );
}

function Chip({ children, onClear }: { children: React.ReactNode; onClear: () => void }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-md border border-border bg-surface-2 py-0.5 pr-1 pl-2 font-mono text-[11px] text-fg-muted">
      {children}
      <button
        type="button"
        onClick={onClear}
        aria-label="Reset"
        className="cursor-pointer rounded px-1 text-fg-subtle hover:bg-surface-3 hover:text-fg"
      >
        ×
      </button>
    </span>
  );
}
