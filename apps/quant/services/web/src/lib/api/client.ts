import type { z } from "zod";
import { errorBodySchema } from "./schemas";

// Browser-side access to the backend, through the /api proxy Route Handler.
// Every response is parsed with its Zod schema before it reaches a component.

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

export async function apiGet<Schema extends z.ZodType>(
  path: string,
  schema: Schema,
  signal?: AbortSignal,
): Promise<z.infer<Schema>> {
  return request(path, schema, { method: "GET", signal });
}

export async function apiSend<Schema extends z.ZodType>(
  method: "POST" | "PUT",
  path: string,
  body: unknown,
  schema: Schema,
  signal?: AbortSignal,
): Promise<z.infer<Schema>> {
  return request(path, schema, { method, body: JSON.stringify(body), signal });
}

export async function apiDelete(path: string): Promise<void> {
  const res = await fetch(`/api${path}`, { method: "DELETE" });
  if (!res.ok) throw new ApiError(res.status, await errorMessage(res));
}

async function request<Schema extends z.ZodType>(
  path: string,
  schema: Schema,
  init: RequestInit,
): Promise<z.infer<Schema>> {
  const res = await fetch(`/api${path}`, {
    ...init,
    headers: { "Content-Type": "application/json" },
  });
  if (!res.ok) throw new ApiError(res.status, await errorMessage(res));
  return schema.parse(await res.json());
}

async function errorMessage(res: Response): Promise<string> {
  try {
    const parsed = errorBodySchema.safeParse(await res.json());
    if (parsed.success) {
      const { detail } = parsed.data;
      // FastAPI validation errors are a list of {msg, loc}; app errors are a string.
      if (Array.isArray(detail)) {
        return detail
          .map((item) => (item && typeof item === "object" && "msg" in item ? String(item.msg) : String(item)))
          .join("; ");
      }
      return String(detail);
    }
  } catch {
    // Not JSON.
  }
  return `${res.status} ${res.statusText}`;
}
