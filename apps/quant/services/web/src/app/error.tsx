"use client";

import { Button } from "@thecontraction/ui-components/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@thecontraction/ui-components/card";

export default function Error({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return (
    <div className="mx-auto max-w-xl px-6 py-24">
      <Card>
        <CardHeader>
          <CardTitle>Something went wrong</CardTitle>
          <CardDescription>
            Usually the research backend is down or returned something unexpected. Check it is running at the
            configured BACKEND_URL.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <pre className="overflow-x-auto rounded-md bg-surface-2 p-3 font-mono text-xs whitespace-pre-wrap text-fg-muted">
            {error.message}
          </pre>
          <Button variant="secondary" className="self-start" onClick={() => retry()}>
            Try again
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
