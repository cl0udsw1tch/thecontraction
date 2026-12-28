import "server-only";

import type { z } from "zod";
import { serverEnv } from "./env";

// The Python backend owns the database; the frontend only ever reads and writes
// through its HTTP API, from the server. Every response is validated with Zod.

export class BackendError extends Error {
  constructor(
    readonly status: number,
    readonly detail: string,
  ) {
    super(detail);
  }
}

export function backendHeaders(extra?: HeadersInit): Headers {
  const headers = new Headers(extra);
  headers.set("X-User-Id", serverEnv.DEV_USER_ID);
  return headers;
}

export function backendUrl(path: string): string {
  return `${serverEnv.BACKEND_URL}${path}`;
}

/** A request whose response body isn't needed (e.g. a 204 from a DELETE). */
export async function backendRequest(path: string, init?: RequestInit): Promise<Response> {
  const res = await fetch(backendUrl(path), {
    ...init,
    headers: backendHeaders({ "Content-Type": "application/json", ...init?.headers }),
  });
  if (!res.ok) throw new BackendError(res.status, await errorDetail(res));
  return res;
}

export async function backendFetch<Schema extends z.ZodType>(
  path: string,
  schema: Schema,
  init?: RequestInit,
): Promise<z.infer<Schema>> {
  const res = await backendRequest(path, init);
  return schema.parse(await res.json());
}

export async function isBackendReachable() {
  try {
    // Short timeout so a hung backend can't stall the page render.
    const res = await fetch(backendUrl("/health"), { signal: AbortSignal.timeout(2000) });
    return res.ok;
  } catch {
    return false;
  }
}

async function errorDetail(res: Response): Promise<string> {
  try {
    const body: unknown = await res.json();
    if (body && typeof body === "object" && "detail" in body) return String(body.detail);
  } catch {
    // Not JSON; fall through to the status text.
  }
  return `${res.status} ${res.statusText}`;
}
