"use client";

import { useState } from "react";
import { Field } from "@thecontraction/ui-components/field";
import { Input } from "@thecontraction/ui-components/input";
import { SegmentedControl } from "@thecontraction/ui-components/segmented-control";
import { Select } from "@thecontraction/ui-components/select";
import { contractListings } from "@/lib/api/endpoints";
import type { Contract, ContractListing, MarketSource } from "@/lib/api/schemas";
import { parseOccSymbol } from "@/lib/contracts";
import { useDebouncedValue } from "@/lib/hooks/use-debounced-value";
import { useQuery } from "@/lib/hooks/use-query";
import { formatDate, formatNumber } from "@/lib/format";

type ContractPickerProps = {
  id: string;
  source: MarketSource | undefined;
  /** OCC symbol of the selected contract. */
  symbol: string;
  /** The day whose listed contracts are offered. */
  asOf: string;
  error?: string;
  onChange: (contract: Contract) => void;
};

/**
 * Ticker, expiry, right and strike, chosen from the contracts the data source actually
 * lists. Changing the expiry or right keeps the nearest strike, so a sweep across
 * expiries doesn't need the strike re-picked each time.
 */
export function ContractPicker({ id, source, symbol, asOf, error, onChange }: ContractPickerProps) {
  const selected = parseOccSymbol(symbol);
  const [ticker, setTicker] = useState(selected?.underlying ?? "");
  const debouncedTicker = useDebouncedValue(ticker.trim().toUpperCase(), 400);

  const key = source && debouncedTicker ? `${source.key}|${debouncedTicker}|${asOf}` : null;
  const listings = useQuery(key, (signal) => contractListings(source!.key, debouncedTicker, asOf, signal));
  const available = listings.data ?? [];

  const sameTicker = selected?.underlying === debouncedTicker;
  const expiries = unique(available.map((l) => l.contract.expiry)).sort();
  const expiry = sameTicker ? selected?.expiry : undefined;
  const right = sameTicker && selected ? selected.right : "call";
  const strikes = unique(
    available.filter((l) => l.contract.expiry === expiry && l.contract.right === right).map((l) => l.contract.strike),
  ).sort((a, b) => a - b);

  const pick = (next: { expiry?: string; right?: "call" | "put"; strike?: number }) => {
    const strike = next.strike ?? (sameTicker ? selected?.strike : undefined);
    const target = { expiry: next.expiry ?? expiry, right: next.right ?? right, strike };
    const candidates = available.filter((l) => l.contract.expiry === target.expiry && l.contract.right === target.right);
    const best = nearestStrike(candidates, target.strike ?? atTheMoney(candidates));
    if (best) onChange(best.contract);
  };

  const tickers = source?.coverage.underlyings;
  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-[5.5rem_1fr] gap-2">
        <Field label="Ticker" htmlFor={`${id}-ticker`}>
          {tickers ? (
            <Select id={`${id}-ticker`} value={ticker} onChange={(event) => setTicker(event.target.value)}>
              {[...new Set([ticker, ...tickers])].filter(Boolean).map((t) => (
                <option key={t}>{t}</option>
              ))}
            </Select>
          ) : (
            <Input
              id={`${id}-ticker`}
              value={ticker}
              maxLength={6}
              onChange={(event) => setTicker(event.target.value.toUpperCase())}
              className="font-mono uppercase"
            />
          )}
        </Field>
        <Field label="Expiry" htmlFor={`${id}-expiry`}>
          <Select
            id={`${id}-expiry`}
            value={expiry ?? ""}
            disabled={expiries.length === 0}
            onChange={(event) => pick({ expiry: event.target.value })}
          >
            {!expiry && <option value="">{listings.loading ? "Loading…" : "Pick an expiry"}</option>}
            {expiry && !expiries.includes(expiry) && <option value={expiry}>{formatDate(expiry)} (not listed)</option>}
            {expiries.map((e) => (
              <option key={e} value={e}>
                {formatDate(e)}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <div className="grid grid-cols-[auto_1fr] items-end gap-2">
        <SegmentedControl
          aria-label="Right"
          options={[
            { value: "call", label: "Call" },
            { value: "put", label: "Put" },
          ]}
          value={sameTicker ? right : null}
          onChange={(value) => pick({ right: value })}
          className="h-9 items-center"
        />
        <Select
          id={id}
          aria-label="Strike"
          aria-invalid={error ? true : undefined}
          value={sameTicker && selected ? String(selected.strike) : ""}
          disabled={strikes.length === 0}
          onChange={(event) => pick({ strike: Number(event.target.value) })}
        >
          {selected && !strikes.includes(selected.strike) && (
            <option value={String(selected.strike)}>{formatNumber(selected.strike)}</option>
          )}
          {strikes.map((strike) => (
            <option key={strike} value={String(strike)}>
              {formatNumber(strike)}
            </option>
          ))}
        </Select>
      </div>
      <p className={error || listings.error ? "text-xs text-negative" : "font-mono text-xs text-fg-subtle"}>
        {error ?? listings.error?.message ?? symbol}
      </p>
    </div>
  );
}

function unique<T>(values: T[]): T[] {
  return [...new Set(values)];
}

function nearestStrike(listings: ContractListing[], strike: number): ContractListing | undefined {
  return listings.reduce<ContractListing | undefined>(
    (best, l) =>
      !best || Math.abs(l.contract.strike - strike) < Math.abs(best.contract.strike - strike) ? l : best,
    undefined,
  );
}

/** The strike whose delta is closest to ±0.5, for a first pick on a new ticker. */
function atTheMoney(listings: ContractListing[]): number {
  const scored = listings.filter((l) => l.delta !== null);
  const best = scored.reduce<ContractListing | undefined>(
    (b, l) => (!b || Math.abs(Math.abs(l.delta!) - 0.5) < Math.abs(Math.abs(b.delta!) - 0.5) ? l : b),
    undefined,
  );
  return best?.contract.strike ?? listings[Math.floor(listings.length / 2)]?.contract.strike ?? 0;
}
