import type { Metadata } from "next";
import { mustBeOwner } from "@/lib/server-api";
import { SolutionForm } from "../solution-form";

export const metadata: Metadata = { title: "New solution" };

export default async function NewSolutionPage() {
  await mustBeOwner();
  return <SolutionForm />;
}
