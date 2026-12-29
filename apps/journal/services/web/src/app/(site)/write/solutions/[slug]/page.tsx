import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getSolution, mustBeOwner } from "@/lib/server-api";
import { SolutionForm } from "../solution-form";

export const metadata: Metadata = { title: "Edit solution" };

export default async function EditSolutionPage({ params }: { params: Promise<{ slug: string }> }) {
  await mustBeOwner();
  const solution = await getSolution((await params).slug);
  if (!solution) notFound();
  return <SolutionForm key={solution.id} solution={solution} />;
}
