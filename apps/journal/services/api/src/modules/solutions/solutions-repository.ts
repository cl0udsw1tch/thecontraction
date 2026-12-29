import type { SolutionInput } from "@thecontraction/journal-contracts";
import type { Database } from "../../database.js";
import type { Prisma } from "../../generated/client.js";

const LISTING = { slug: true, title: true, difficulty: true, topics: true, description: true, solvedOn: true } as const;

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
    return this.database.solution.findUnique({ where: { slug } });
  }

  async slugs(): Promise<Set<string>> {
    return new Set((await this.database.solution.findMany({ select: { slug: true } })).map(({ slug }) => slug));
  }

  create(slug: string, solution: SolutionInput) {
    return this.database.solution.create({ data: { slug, ...toRow(solution) } });
  }

  /** Null when there is no such solution. */
  async change(id: string, solution: SolutionInput) {
    const [changed] = await this.database.solution.updateManyAndReturn({ where: { id }, data: toRow(solution) });
    return changed ?? null;
  }

  async delete(id: string): Promise<boolean> {
    return (await this.database.solution.deleteMany({ where: { id } })).count > 0;
  }
}
