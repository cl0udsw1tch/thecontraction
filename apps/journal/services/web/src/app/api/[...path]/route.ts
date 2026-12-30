import type { NextRequest } from "next/server";
import { authorization } from "@/lib/login";
import { journalApiUrl } from "@/lib/server-api";

const HEADERS = ["content-type", "cache-control", "content-security-policy", "x-content-type-options"];

/** Passes requests from the browser on to journal-api, which isn't reachable from it. That checks who may do what. */
async function forward(request: NextRequest): Promise<Response> {
  const { pathname, search } = request.nextUrl;
  const passed = new Headers(await authorization());
  const contentType = request.headers.get("content-type");
  if (contentType !== null) passed.set("content-type", contentType);
  try {
    const answer = await fetch(journalApiUrl() + pathname + search, {
      method: request.method,
      headers: passed,
      body: request.method === "GET" ? null : await request.arrayBuffer(),
      cache: "no-store",
      signal: AbortSignal.timeout(60_000),
    });
    const headers = new Headers();
    for (const name of HEADERS) {
      const value = answer.headers.get(name);
      if (value !== null) headers.set(name, value);
    }
    return new Response(answer.body, { status: answer.status, headers });
  } catch (error) {
    console.error(error);
    return Response.json({ error: "journal_api_unavailable" }, { status: 502 });
  }
}

export { forward as GET, forward as POST, forward as PUT, forward as PATCH, forward as DELETE };
