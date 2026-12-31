import type { SolutionInput } from "@thecontraction/journal-contracts";
import type { Database } from "../../database.js";
import type { Prisma } from "../../generated/client.js";

const LISTING = { slug: true, title: true, difficulty: true, topics: true, description: true, solvedOn: true } as const;

/** Not for readers. */
const PRIVATE = { owner: true, createdAt: true } as const;

const toRow = ({ explanation, code, solvedOn, ...rest }: SolutionInput) => ({
  ...rest,
  explanation: explanation as Prisma.InputJsonValue,
  code: code as Prisma.InputJsonValue,
  solvedOn: new Date(`${solvedOn}T00:00:00Z`),
});

export class SolutionsRepository {
  constructor(private readonly database: Database) {}

  list() {
    return this.database.solution.findMany({ select: LISTING, orderBy: [{ solvedOn: "desc" }, { createdAt: "desc" }, { title: "asc" }] });
  }

  find(slug: string) {
    return this.database.solution.findUnique({ where: { slug }, omit: PRIVATE });
  }

  async slugs(): Promise<Set<string>> {
    return new Set((await this.database.solution.findMany({ select: { slug: true } })).map(({ slug }) => slug));
  }

  create(owner: string, slug: string, solution: SolutionInput) {
    return this.database.solution.create({ data: { owner, slug, ...toRow(solution) }, omit: PRIVATE });
  }

  /** Null when the owner has no such solution. */
  async change(owner: string, id: string, solution: SolutionInput) {
    const [changed] = await this.database.solution.updateManyAndReturn({ where: { id, owner }, data: toRow(solution), omit: PRIVATE });
    return changed ?? null;
  }

  async delete(owner: string, id: string): Promise<boolean> {
    return (await this.database.solution.deleteMany({ where: { id, owner } })).count > 0;
  }
}
