import { cn } from "../lib/cn";

// Numeric columns right-align in monospace tabular figures so digits line up
// across rows (prices, greeks, P&L).
const numericStyles = "text-right font-mono tabular-nums";

export function Table({ className, ...props }: React.ComponentProps<"table">) {
  return (
    <div className="w-full overflow-x-auto">
      <table className={cn("w-full border-collapse text-sm", className)} {...props} />
    </div>
  );
}

export function TableHeader({ className, ...props }: React.ComponentProps<"thead">) {
  return <thead className={cn("border-b border-border", className)} {...props} />;
}

export function TableBody({ className, ...props }: React.ComponentProps<"tbody">) {
  return <tbody className={cn("[&_tr:last-child]:border-0", className)} {...props} />;
}

export function TableRow({ className, ...props }: React.ComponentProps<"tr">) {
  return (
    <tr className={cn("border-b border-border transition-colors hover:bg-surface-2/60", className)} {...props} />
  );
}

type CellProps = { numeric?: boolean };

export function TableHead({ className, numeric, ...props }: React.ComponentProps<"th"> & CellProps) {
  return (
    <th
      className={cn(
        "h-9 px-3 text-left align-middle text-xs font-medium whitespace-nowrap text-fg-subtle",
        numeric && "text-right",
        className,
      )}
      {...props}
    />
  );
}

export function TableCell({ className, numeric, ...props }: React.ComponentProps<"td"> & CellProps) {
  return (
    <td
      className={cn("h-10 px-3 align-middle whitespace-nowrap text-fg", numeric && numericStyles, className)}
      {...props}
    />
  );
}
