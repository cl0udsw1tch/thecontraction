import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { Badge } from "@thecontraction/ui-components/badge";
import { buttonVariants } from "@thecontraction/ui-components/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@thecontraction/ui-components/card";
import { Skeleton } from "@thecontraction/ui-components/skeleton";
import { isBackendReachable } from "@/lib/backend";

export default function Home() {
  return (
    <div className="relative">
      <div aria-hidden className="bg-grid pointer-events-none absolute inset-x-0 top-0 h-96" />

      <section className="relative mx-auto max-w-6xl px-6 pt-24 pb-16">
        <Badge variant="accent">Research preview</Badge>
        <h1 className="mt-5 max-w-2xl text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
          Options strategy research
        </h1>
        <p className="mt-4 max-w-xl text-fg-muted text-pretty">
          Backtest and paper-trade options strategies, then compare how each scheme actually performs.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/strategies" className={buttonVariants()}>
            Strategies
          </Link>
          <Link href="/history" className={buttonVariants({ variant: "outline" })}>
            History
          </Link>
        </div>
      </section>

      <section className="relative mx-auto max-w-6xl px-6 pb-24">
        <Card>
          <CardHeader>
            <CardTitle>System status</CardTitle>
            <CardDescription>Connectivity of the services this app depends on.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <StatusRow label="Research backend">
              <Suspense fallback={<Skeleton className="h-5 w-20" />}>
                <BackendStatus />
              </Suspense>
            </StatusRow>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}

function StatusRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between text-sm">
      <span className="text-fg-muted">{label}</span>
      {children}
    </div>
  );
}

async function BackendStatus() {
  await connection();
  const reachable = await isBackendReachable();

  return reachable ? <Badge variant="positive">Connected</Badge> : <Badge variant="negative">Unreachable</Badge>;
}
