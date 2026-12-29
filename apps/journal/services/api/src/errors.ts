import type { ErrorRequestHandler } from "express";
import { z } from "zod";

/** An answer other than success that the caller can act on. Thrown by services, sent by `handleError`. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
  ) {
    super(code);
  }
}

export const notFound = (code = "not_found") => new ApiError(404, code);

/** Parses part of a request, or answers 400. */
export function parse<T>(schema: z.ZodType<T>, value: unknown): T {
  const parsed = schema.safeParse(value);
  if (!parsed.success) throw new ApiError(400, "invalid_request");
  return parsed.data;
}

/** The id in a path. One that isn't a uuid is simply not found. */
export function pathId(value: unknown): string {
  const parsed = z.uuid().safeParse(value);
  if (!parsed.success) throw notFound();
  return parsed.data;
}

export const handleError: ErrorRequestHandler = (error, _request, response, _next) => {
  if (error instanceof ApiError) {
    response.status(error.status).json({ error: error.code });
    return;
  }
  // Express and its body parsers set a status on what the caller did wrong
  const status = typeof error?.status === "number" ? error.status : 500;
  if (status >= 500) console.error(error);
  response.status(status).json({ error: status >= 500 ? "internal_error" : status === 413 ? "too_large" : "invalid_request" });
};
