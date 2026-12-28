import { cn } from "../lib/cn";

type StatProps = React.ComponentProps<"div"> & {
  label: string;
  value: React.ReactNode;
  /** Change vs. a baseline, pre-formatted by the caller (e.g. "+2.4%"). */
  delta?: string;
  trend?: "up" | "down" | "flat";
};

const trendStyles = {
  up: "text-positive",
  down: "text-negative",
  flat: "text-fg-subtle",
};

export function Stat({ label, value, delta, trend = "flat", className, ...props }: StatProps) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)} {...props}>
      <span className="text-xs text-fg-subtle">{label}</span>
      <div className="flex items-baseline gap-2">
        <span className="font-mono text-2xl font-medium tracking-tight text-fg tabular-nums">{value}</span>
        {delta && <span className={cn("font-mono text-xs tabular-nums", trendStyles[trend])}>{delta}</span>}
      </div>
    </div>
  );
}
