import type { ErrorRequestHandler } from "express";
import { z } from "zod";

/** An answer other than success that the caller can act on. Thrown by services, sent by `handleError`. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    readonly details: Record<string, unknown> = {},
  ) {
    super(code);
  }
}

export const notFound = () => new ApiError(404, "not_found");

/** Parses part of a request, or answers 400 with what is wrong with it. */
export function parse<T>(schema: z.ZodType<T>, value: unknown, code = "invalid_request"): T {
  const parsed = schema.safeParse(value);
  if (!parsed.success) throw new ApiError(400, code, { issues: parsed.error.issues });
  return parsed.data;
}

/** The id in a path. One that isn't a uuid can't be any paper's, so it is simply not found. */
export function paperId(value: unknown): string {
  const parsed = z.uuid().safeParse(value);
  if (!parsed.success) throw notFound();
  return parsed.data;
}

export const handleError: ErrorRequestHandler = (error, _request, response, _next) => {
  if (error instanceof ApiError) {
    response.status(error.status).json({ error: error.code, ...error.details });
    return;
  }
  // Express and its body parsers set a status on what the caller did wrong
  const status = typeof error?.status === "number" ? error.status : 500;
  if (status >= 500) console.error(error);
  response.status(status).json({ error: status >= 500 ? "internal_error" : status === 413 ? "too_large" : "invalid_request" });
};
