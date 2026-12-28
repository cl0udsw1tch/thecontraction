import { connection } from "next/server";
import { backendHeaders, backendUrl } from "@/lib/backend";

// Backend-for-frontend proxy: the browser calls /api/*, this forwards to the Python
// backend with the server-side credentials, so the backend URL and auth never reach
// the client. Route Handlers (unlike Server Actions) run in parallel, which charts need.

type Context = { params: Promise<{ path: string[] }> };

// Response headers the browser needs beyond the content type: a served file's name and
// how long it may be cached (archived papers).
const PASSED_HEADERS = ["Content-Disposition", "Cache-Control"] as const;

async function forward(request: Request, { params }: Context): Promise<Response> {
  await connection();
  const { path } = await params;
  const search = new URL(request.url).search;
  const body = request.method === "GET" || request.method === "DELETE" ? undefined : await request.text();
  const upstream = await fetch(backendUrl(`/${path.map(encodeURIComponent).join("/")}${search}`), {
    method: request.method,
    headers: backendHeaders({ "Content-Type": "application/json" }),
    body,
  });
  const headers = new Headers({ "Content-Type": upstream.headers.get("Content-Type") ?? "application/json" });
  for (const name of PASSED_HEADERS) {
    const value = upstream.headers.get(name);
    if (value) headers.set(name, value);
  }
  return new Response(upstream.status === 204 ? null : upstream.body, { status: upstream.status, headers });
}

export { forward as DELETE, forward as GET, forward as POST, forward as PUT };
