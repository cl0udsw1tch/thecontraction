import type { NextRequest } from "next/server";
import { journalApiUrl } from "@/lib/server-api";

const HEADERS = ["content-type", "cache-control", "content-security-policy", "x-content-type-options"];

/** Passes requests from the browser on to journal-api, which isn't reachable from it. That checks who may do what. */
async function forward(request: NextRequest): Promise<Response> {
  const { pathname, search } = request.nextUrl;
  const passed = new Headers();
  for (const name of ["content-type", "cookie"]) {
    const value = request.headers.get(name);
    if (value !== null) passed.set(name, value);
  }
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
    for (const cookie of answer.headers.getSetCookie()) headers.append("set-cookie", cookie);
    return new Response(answer.body, { status: answer.status, headers });
  } catch (error) {
    console.error(error);
    return Response.json({ error: "journal_api_unavailable" }, { status: 502 });
  }
}

export { forward as GET, forward as POST, forward as PUT, forward as PATCH, forward as DELETE };
