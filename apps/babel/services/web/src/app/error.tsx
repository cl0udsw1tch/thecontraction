"use client";

import { Button } from "@thecontraction/ui-components/button";

export default function ErrorPage({ retry }: { retry: () => void }) {
  return (
    <main className="mx-auto flex max-w-lg flex-1 flex-col items-start justify-center gap-4 px-6 py-16">
      <h1 className="text-2xl font-semibold">Your papers can&apos;t be reached</h1>
      <p className="text-fg-muted">
        Babel or the paper editor isn&apos;t running. <code className="font-mono text-fg">npm start babel</code> in the repository starts both.
      </p>
      <Button onClick={() => retry()}>Try again</Button>
    </main>
  );
}
