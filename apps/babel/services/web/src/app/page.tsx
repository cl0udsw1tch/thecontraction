import { healthResponseSchema, type HealthResponse } from "@thecontraction/babel-contracts";
import { Badge } from "@thecontraction/ui-components/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@thecontraction/ui-components/card";
import { connection } from "next/server";

// Server-side address of babel-api (inside compose this is the service name, not localhost).
const apiUrl = process.env.BABEL_API_URL ?? "http://localhost:5101";

async function fetchHealth(): Promise<HealthResponse | null> {
  try {
    const response = await fetch(`${apiUrl}/api/health`, { cache: "no-store", signal: AbortSignal.timeout(3_000) });
    // The API answers 503 with the same body shape when a check is down, so parse either way.
    return healthResponseSchema.parse(await response.json());
  } catch {
    return null;
  }
}

function CheckBadge({ status }: { status: "ok" | "down" | undefined }) {
  return <Badge variant={status === "ok" ? "positive" : "negative"}>{status ?? "unreachable"}</Badge>;
}

export default async function HomePage() {
  await connection(); // Render on every request: the health is live data.
  const health = await fetchHealth();

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6 px-6 py-10">
      <div>
        <h1 className="text-2xl font-semibold">Babel</h1>
        <p className="mt-1 text-fg-muted">Your library of papers will live here.</p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Status</CardTitle>
          <CardDescription>What this app depends on, checked just now.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-2 text-sm">
          <div className="flex items-center justify-between">
            <span>babel-api</span>
            <CheckBadge status={health ? "ok" : undefined} />
          </div>
          <div className="flex items-center justify-between">
            <span>Database</span>
            <CheckBadge status={health?.checks.database} />
          </div>
          <div className="flex items-center justify-between">
            <span>tex-editor</span>
            <CheckBadge status={health?.checks.texEditor} />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
