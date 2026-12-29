import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@thecontraction/ui-components/badge";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@thecontraction/ui-components/card";
import { Skeleton } from "@thecontraction/ui-components/skeleton";
import { strategyListSchema } from "@/lib/api/schemas";
import { backendFetch } from "@/lib/backend";
import { describeParameters } from "@/lib/parameters";

export const metadata: Metadata = { title: "Strategies" };

export default function StrategiesPage() {
  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-8 px-6 py-12">
      <PageHeader
        title="Strategies"
        description="The trading schemes under research. Open one to configure it and run it over a contract's history."
      />
      <Suspense fallback={<ListSkeleton />}>
        <StrategyList />
      </Suspense>
    </div>
  );
}

async function StrategyList() {
  const strategies = await backendFetch("/strategies", strategyListSchema);

  return (
    <ul className="grid gap-4 md:grid-cols-2">
      {strategies.map((strategy) => {
        const sections = describeParameters(strategy.parameters_schema);
        const parameterCount = sections.reduce((count, section) => count + section.fields.length, 0);
        return (
          <li key={strategy.key}>
            <Link href={`/strategies/${strategy.key}`} className="group block h-full rounded-lg">
              <Card className="flex h-full flex-col transition-colors group-hover:border-border-strong group-hover:bg-surface-2/50">
                <CardHeader>
                  <div className="flex items-center justify-between gap-3">
                    <CardTitle className="text-base">{strategy.name}</CardTitle>
                    <div className="flex gap-1.5">
                      {strategy.analyzable && <Badge variant="accent">Bayesian</Badge>}
                      <Badge>v{strategy.version}</Badge>
                    </div>
                  </div>
                  <CardDescription className="mt-1 text-pretty">{strategy.description}</CardDescription>
                </CardHeader>
                <CardContent className="flex-1" />
                <CardFooter className="gap-4 font-mono text-xs text-fg-subtle">
                  <span>{strategy.key}</span>
                  <span>{parameterCount} parameters</span>
                  {strategy.equations.length > 0 && <span>{strategy.equations.length} equations</span>}
                </CardFooter>
              </Card>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function ListSkeleton() {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Skeleton className="h-44" />
      <Skeleton className="h-44" />
    </div>
  );
}
