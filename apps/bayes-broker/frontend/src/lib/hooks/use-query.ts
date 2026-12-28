"use client";

import { useEffect, useEffectEvent, useState } from "react";

type Settled<T> = { key: string; data?: T; error?: Error };

export type QueryResult<T> = {
  /** The latest successful result; kept while a newer request is in flight. */
  data: T | undefined;
  error: Error | undefined;
  loading: boolean;
};

/**
 * Runs `fetcher` whenever `key` changes (null skips), aborting the request it
 * replaces so a slow, stale response can never overwrite a newer one.
 */
export function useQuery<T>(key: string | null, fetcher: (signal: AbortSignal) => Promise<T>): QueryResult<T> {
  const [settled, setSettled] = useState<Settled<T> | null>(null);
  const run = useEffectEvent(fetcher);

  useEffect(() => {
    if (key === null) return;
    const controller = new AbortController();
    run(controller.signal).then(
      (data) => setSettled({ key, data }),
      (error: unknown) => {
        if (controller.signal.aborted) return;
        setSettled((prev) => ({
          key,
          data: prev?.data,
          error: error instanceof Error ? error : new Error(String(error)),
        }));
      },
    );
    return () => controller.abort();
  }, [key]);

  return {
    data: settled?.data,
    error: settled?.key === key ? settled.error : undefined,
    loading: key !== null && settled?.key !== key,
  };
}
