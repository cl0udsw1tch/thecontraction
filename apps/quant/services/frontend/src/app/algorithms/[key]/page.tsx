import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AnalysisWorkbench } from "@/components/algorithms/analysis-workbench";
import { PageHeader } from "@/components/layout/page-header";
import { Tex } from "@/components/math/tex";
import { Badge } from "@thecontraction/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@thecontraction/ui/card";
import { Skeleton } from "@thecontraction/ui/skeleton";
import { algorithmSchema, marketSourceListSchema, type Algorithm } from "@/lib/api/schemas";
import { BackendError, backendFetch } from "@/lib/backend";
import { describeParameters, getAt } from "@/lib/parameters";

export default function AlgorithmPage({ params }: PageProps<"/algorithms/[key]">) {
  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-8 px-6 py-10">
      <Link href="/algorithms" className="self-start text-xs text-fg-subtle transition-colors hover:text-fg">
        ← Algorithms
      </Link>
      <Suspense fallback={<DetailSkeleton />}>
        <AlgorithmDetail params={params} />
      </Suspense>
    </div>
  );
}

async function AlgorithmDetail({ params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  const [algorithm, sources] = await Promise.all([
    backendFetch(`/algorithms/${encodeURIComponent(key)}`, algorithmSchema).catch((error: unknown) => {
      if (error instanceof BackendError && error.status === 404) notFound();
      throw error;
    }),
    backendFetch("/market/sources", marketSourceListSchema),
  ]);

  return (
    <>
      <PageHeader
        title={algorithm.name}
        description={algorithm.description}
        eyebrow={
          <div className="flex gap-1.5">
            {algorithm.analyzable && <Badge variant="accent">Bayesian</Badge>}
            <Badge>v{algorithm.version}</Badge>
            <Badge className="normal-case">{algorithm.key}</Badge>
          </div>
        }
      />
      {algorithm.analyzable ? (
        <AnalysisWorkbench algorithm={algorithm} sources={sources} />
      ) : (
        <DefaultParameters algorithm={algorithm} />
      )}
      {algorithm.equations.length > 0 && <Equations algorithm={algorithm} />}
    </>
  );
}

function Equations({ algorithm }: { algorithm: Algorithm }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Model</CardTitle>
        <CardDescription>The equations the algorithm runs, in order.</CardDescription>
      </CardHeader>
      <CardContent>
        <ol className="flex flex-col divide-y divide-border">
          {algorithm.equations.map((equation, index) => (
            <li key={equation.label} className="grid gap-2 py-4 first:pt-0 last:pb-0 md:grid-cols-[10rem_minmax(0,1fr)]">
              <span className="pt-2 font-mono text-xs text-fg-subtle">
                {String(index + 1).padStart(2, "0")} · {equation.label}
              </span>
              <Tex latex={equation.latex} display className="text-[0.95rem] text-fg" />
            </li>
          ))}
        </ol>
      </CardContent>
    </Card>
  );
}

/** Algorithms without an analysis view (not Bayesian) show their default configuration. */
function DefaultParameters({ algorithm }: { algorithm: Algorithm }) {
  const sections = describeParameters(algorithm.parameters_schema);
  return (
    <Card>
      <CardHeader>
        <CardTitle>Default configuration</CardTitle>
        <CardDescription>
          This algorithm trades on rules rather than a posterior, so it has no analysis view. Backtest it instead.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-6">
        {sections.map((section) => (
          <section key={section.key} className="flex flex-col gap-3">
            <h2 className="text-xs font-medium tracking-wide text-fg-muted uppercase">{section.title}</h2>
            <dl className="grid gap-x-8 gap-y-2 font-mono text-xs sm:grid-cols-2 lg:grid-cols-3">
              {section.fields.map((field) => (
                <div key={field.path.join(".")} className="flex justify-between gap-3 border-b border-border/60 pb-1.5">
                  <dt className="text-fg-subtle">{field.label}</dt>
                  <dd className="text-fg">{JSON.stringify(getAt(algorithm.defaults, field.path))}</dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </CardContent>
    </Card>
  );
}

function DetailSkeleton() {
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-3">
        <Skeleton className="h-5 w-32" />
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-4 w-full max-w-xl" />
      </div>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <Skeleton className="h-[34rem]" />
        <Skeleton className="h-[34rem]" />
      </div>
    </div>
  );
}
