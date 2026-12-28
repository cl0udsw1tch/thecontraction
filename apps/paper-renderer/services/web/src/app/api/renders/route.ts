// The embed page posts here (same origin); this forwards to paper-renderer-api so the browser never needs its address.
const apiUrl = process.env.PAPER_RENDERER_API_URL ?? "http://localhost:5110";

export async function POST(request: Request) {
  const upstream = await fetch(`${apiUrl}/renders`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: await request.text(),
    signal: AbortSignal.timeout(120_000),
  }).catch(() => null);
  if (!upstream) return Response.json({ error: "renderer_unreachable" }, { status: 502 });
  return new Response(upstream.body, {
    status: upstream.status,
    headers: { "content-type": upstream.headers.get("content-type") ?? "application/json" },
  });
}
