import type { NextRequest } from "next/server";
import { authorization } from "@/lib/login";
import { babelApiUrl } from "@/lib/server-api";

const HEADERS = ["content-type", "cache-control", "content-security-policy", "x-content-type-options"];

/** Passes requests from the browser on to babel-api, which isn't reachable from it. That checks who is asking. */
async function forward(request: NextRequest): Promise<Response> {
  const { pathname, search } = request.nextUrl;
  const contentType = request.headers.get("content-type");
  try {
    const answer = await fetch(babelApiUrl() + pathname + search, {
      method: request.method,
      headers: { ...(await authorization()), ...(contentType !== null && { "content-type": contentType }) },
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
    return Response.json({ error: "babel_api_unavailable" }, { status: 502 });
  }
}

export { forward as GET, forward as POST, forward as PUT, forward as PATCH, forward as DELETE };
