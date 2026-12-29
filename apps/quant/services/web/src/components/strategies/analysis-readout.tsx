import { Badge } from "@thecontraction/ui-components/badge";
import { Stat } from "@thecontraction/ui-components/stat";
import type { Analysis, Decision } from "@/lib/api/schemas";
import { formatDate, formatNumber, formatSigned } from "@/lib/format";

const DECISION_BADGE = {
  buy: { variant: "positive", label: "Buy" },
  sell: { variant: "negative", label: "Sell" },
  hold: { variant: "neutral", label: "Hold" },
} as const satisfies Record<Decision, { variant: string; label: string }>;

/** The decision at the current tick and the estimates behind it. */
export function AnalysisReadout({ analysis }: { analysis: Analysis }) {
  const horizon = analysis.forecast.at(-1);
  const edge = analysis.map_estimate - analysis.current_price;
  const decision = DECISION_BADGE[analysis.decision];

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-2 gap-5 sm:grid-cols-4">
        <Stat label={`Premium · ${formatDate(analysis.current)}`} value={formatNumber(analysis.current_price)} />
        <Stat
          label={`MAP · t+${horizon?.steps_ahead ?? 1}`}
          value={formatNumber(analysis.map_estimate)}
          delta={formatSigned(edge)}
          trend={edge > 0 ? "up" : edge < 0 ? "down" : "flat"}
        />
        <Stat label="Forecast σ" value={horizon ? formatNumber(horizon.estimate.std) : "—"} />
        <div className="flex flex-col gap-1.5">
          <span className="text-xs text-fg-subtle">Decision</span>
          <div className="flex h-8 items-center">
            <Badge variant={decision.variant} className="px-2 py-1 text-xs">
              {decision.label}
            </Badge>
          </div>
        </div>
      </div>

      <dl className="grid grid-cols-2 gap-x-6 gap-y-2 font-mono text-xs sm:grid-cols-3">
        {analysis.state.map((s) => (
          <Estimate key={s.variable} label={s.variable} mean={s.estimate.mean} std={s.estimate.std} />
        ))}
      </dl>

      {analysis.notes.length > 0 && (
        <ul className="flex flex-col gap-1 text-xs text-fg-subtle">
          {analysis.notes.map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Estimate({ label, mean, std }: { label: string; mean: number; std: number }) {
  // Volatilities and other small quantities need more digits than prices.
  const digits = Math.abs(mean) < 1 ? 4 : 2;
  return (
    <div className="flex items-baseline justify-between gap-3 border-b border-border/60 pb-1.5">
      <dt className="text-fg-subtle">{label}</dt>
      <dd className="text-fg tabular-nums">
        {formatNumber(mean, digits)}
        <span className="text-fg-subtle"> ± {formatNumber(std, digits)}</span>
      </dd>
    </div>
  );
}
