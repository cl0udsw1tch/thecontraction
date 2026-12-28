const dateFormat = new Intl.DateTimeFormat("en-US", {
  year: "numeric",
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});

export function formatNumber(value: number, digits = 2): string {
  return value.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

export function formatSigned(value: number, digits = 2): string {
  return `${value >= 0 ? "+" : "−"}${formatNumber(Math.abs(value), digits)}`;
}

export function formatPercent(value: number, digits = 1): string {
  return `${formatNumber(value * 100, digits)}%`;
}

export function formatDate(value: string | number | Date): string {
  return dateFormat.format(new Date(value));
}

/** "SPY 590 C · Jun 20, 2025" */
export function formatContract(contract: { underlying: string; strike: number; right: string; expiry: string }) {
  const right = contract.right === "call" ? "C" : "P";
  return `${contract.underlying} ${contract.strike} ${right} · ${formatDate(contract.expiry)}`;
}
