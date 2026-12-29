"use client";

import { useActionState } from "react";
import { trackTicker, type TrackTickerState } from "@/app/history/actions";
import { Button } from "@thecontraction/ui-components/button";
import { Input } from "@thecontraction/ui-components/input";

export function TrackTickerForm() {
  const [state, action, pending] = useActionState<TrackTickerState, FormData>(trackTicker, {});

  return (
    <form action={action} className="flex flex-col gap-1.5">
      <div className="flex gap-2">
        <Input
          name="symbol"
          placeholder="Ticker, e.g. QQQ"
          aria-label="Ticker to track"
          aria-invalid={state.error ? true : undefined}
          aria-describedby={state.error ? "track-ticker-error" : undefined}
          maxLength={10}
          autoComplete="off"
          // Reset after a successful add; keep the typed value after an error.
          key={state.symbol}
          className="w-44 font-mono uppercase placeholder:normal-case"
        />
        <Button type="submit" variant="secondary" loading={pending}>
          Track
        </Button>
      </div>
      {state.error && (
        <p id="track-ticker-error" className="text-xs text-negative">
          {state.error}
        </p>
      )}
    </form>
  );
}
