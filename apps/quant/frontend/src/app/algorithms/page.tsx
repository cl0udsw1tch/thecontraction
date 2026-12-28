import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@thecontraction/ui/badge";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@thecontraction/ui/card";
import { Skeleton } from "@thecontraction/ui/skeleton";
import { algorithmListSchema } from "@/lib/api/schemas";
import { backendFetch } from "@/lib/backend";
import { describeParameters } from "@/lib/parameters";

export const metadata: Metadata = { title: "Algorithms" };

export default function AlgorithmsPage() {
  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-8 px-6 py-12">
      <PageHeader
        title="Algorithms"
        description="The trading schemes under research. Open one to configure it and run it over a contract's history."
      />
      <Suspense fallback={<ListSkeleton />}>
        <AlgorithmList />
      </Suspense>
    </div>
  );
}

async function AlgorithmList() {
  const algorithms = await backendFetch("/algorithms", algorithmListSchema);

  return (
    <ul className="grid gap-4 md:grid-cols-2">
      {algorithms.map((algorithm) => {
        const sections = describeParameters(algorithm.parameters_schema);
        const parameterCount = sections.reduce((count, section) => count + section.fields.length, 0);
        return (
          <li key={algorithm.key}>
            <Link href={`/algorithms/${algorithm.key}`} className="group block h-full rounded-lg">
              <Card className="flex h-full flex-col transition-colors group-hover:border-border-strong group-hover:bg-surface-2/50">
                <CardHeader>
                  <div className="flex items-center justify-between gap-3">
                    <CardTitle className="text-base">{algorithm.name}</CardTitle>
                    <div className="flex gap-1.5">
                      {algorithm.analyzable && <Badge variant="accent">Bayesian</Badge>}
                      <Badge>v{algorithm.version}</Badge>
                    </div>
                  </div>
                  <CardDescription className="mt-1 text-pretty">{algorithm.description}</CardDescription>
                </CardHeader>
                <CardContent className="flex-1" />
                <CardFooter className="gap-4 font-mono text-xs text-fg-subtle">
                  <span>{algorithm.key}</span>
                  <span>{parameterCount} parameters</span>
                  {algorithm.equations.length > 0 && <span>{algorithm.equations.length} equations</span>}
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
