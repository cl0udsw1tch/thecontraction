import { FitEquations, FormattedText } from "@thecontraction/paper-reader";
import { buttonVariants } from "@thecontraction/ui-components/button";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Difficulty } from "@/components/difficulty";
import { Meta, Tag } from "@/components/meta";
import { PageTitle } from "@/components/page-title";
import { showDay } from "@/lib/dates";
import { getSolution, canWrite } from "@/lib/server-api";
import { SolutionCode } from "./solution-code";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const solution = await getSolution((await params).slug);
  return solution ? { title: solution.title, description: solution.description } : {};
}

export default async function SolutionPage({ params }: Props) {
  const solution = await getSolution((await params).slug);
  if (!solution) notFound();
  return (
    <main className="px-tool py-5">
      <PageTitle>{solution.title}</PageTitle>
      <Meta className="mt-2 mb-3.5">
        <Difficulty level={solution.difficulty} />
        {solution.topics.map((topic) => (
          <Tag key={topic}>{topic}</Tag>
        ))}
        <span>{showDay(solution.solvedOn)}</span>
      </Meta>
      <div className="grid items-start gap-7 lg:grid-cols-[minmax(0,340px)_minmax(0,1fr)]">
        <div className="flex flex-col gap-3.5">
          <p>{solution.description}</p>
          <p>
            <a href={solution.url} className="text-accent hover:underline">
              Read the problem on Leetcode
            </a>
          </p>
          {solution.explanation.length > 0 && (
            <FitEquations className="flex flex-col gap-3.5">
              <FormattedText paragraphs={solution.explanation} />
            </FitEquations>
          )}
          {(await canWrite()) && (
            <Link href={`/write/solutions/${solution.slug}`} className={buttonVariants({ variant: "secondary", className: "self-start" })}>
              {solution.explanation.length > 0 ? "Edit" : "Edit or add an explanation"}
            </Link>
          )}
        </div>
        <SolutionCode code={solution.code} />
      </div>
    </main>
  );
}
