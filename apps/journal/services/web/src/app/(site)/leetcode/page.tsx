import type { Metadata } from "next";
import { getSolutions } from "@/lib/server-api";
import { SolutionList } from "./solution-list";

export const metadata: Metadata = { title: "Leetcode" };

export default async function LeetcodePage() {
  return <SolutionList solutions={await getSolutions()} />;
}
