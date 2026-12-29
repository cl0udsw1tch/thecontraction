"use client";

import { Button } from "@thecontraction/ui-components/button";
import { PageTitle } from "@/components/page-title";

export default function ErrorPage({ retry }: { retry: () => void }) {
  return (
    <main className="px-tool flex flex-1 flex-col items-start gap-4 py-16">
      <PageTitle note="Something isn't working right now.">This page can&apos;t be shown</PageTitle>
      <Button onClick={() => retry()}>Try again</Button>
    </main>
  );
}
