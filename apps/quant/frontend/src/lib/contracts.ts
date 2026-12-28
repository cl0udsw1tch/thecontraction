import type { Contract } from "@/lib/api/schemas";

// OCC compact option symbols: root, yymmdd expiry, C/P, strike × 1000 in 8 digits,
// e.g. SPY250620C00590000. The backend's OptionContract.symbol is the reference.
const OCC_SYMBOL = /^([A-Z.]{1,6})(\d{2})(\d{2})(\d{2})([CP])(\d{8})$/;

export function parseOccSymbol(symbol: string): Contract | null {
  const match = OCC_SYMBOL.exec(symbol);
  if (!match) return null;
  const [, underlying, yy, mm, dd, right, strike] = match;
  return {
    symbol,
    underlying,
    expiry: `20${yy}-${mm}-${dd}`,
    strike: Number(strike) / 1000,
    right: right === "C" ? "call" : "put",
  };
}
