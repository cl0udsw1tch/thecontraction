import type { Solution, SolutionInput, SolutionListing } from "@thecontraction/journal-contracts";
import { notFound } from "../../errors.js";
import { freeSlug, slugOf } from "../../slugs.js";
import type { SolutionsRepository } from "./solutions-repository.js";

type Row = NonNullable<Awaited<ReturnType<SolutionsRepository["find"]>>>;

export class SolutionsService {
  constructor(private readonly solutions: SolutionsRepository) {}

  async list(): Promise<SolutionListing[]> {
    return (await this.solutions.list()).map((row) => ({ ...row, solvedOn: day(row.solvedOn) }));
  }

  async get(slug: string): Promise<Solution> {
    const row = await this.solutions.find(slug);
    if (!row) throw notFound();
    return toSolution(row);
  }

  async create(owner: string, solution: SolutionInput): Promise<Solution> {
    const slug = freeSlug(slugOf(solution.title, "solution"), await this.solutions.slugs());
    return toSolution(await this.solutions.create(owner, slug, tidy(solution)));
  }

  /** Its address stays the same. */
  async change(owner: string, id: string, solution: SolutionInput): Promise<Solution> {
    const row = await this.solutions.change(owner, id, tidy(solution));
    if (!row) throw notFound();
    return toSolution(row);
  }

  async delete(owner: string, id: string): Promise<void> {
    if (!(await this.solutions.delete(owner, id))) throw notFound();
  }
}

const day = (date: Date) => date.toISOString().slice(0, 10);
const tidy = (solution: SolutionInput): SolutionInput => ({ ...solution, explanation: solution.explanation.filter((paragraph) => paragraph.length > 0) });

function toSolution(row: Row): Solution {
  return { ...row, solvedOn: day(row.solvedOn), explanation: row.explanation as Solution["explanation"], code: row.code as Solution["code"] };
}
