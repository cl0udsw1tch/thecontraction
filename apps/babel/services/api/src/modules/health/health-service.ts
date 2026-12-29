import type { HealthResponse } from "@thecontraction/babel-contracts";
import type { PrismaClient } from "@thecontraction/babel-db";
import type { PaperEditorClient } from "../../paper-editor-client.js";

export class HealthService {
  constructor(
    private readonly database: PrismaClient,
    private readonly paperEditor: PaperEditorClient,
  ) {}

  async check(): Promise<HealthResponse> {
    const [database, paperEditor] = await Promise.all([
      this.database.$queryRaw`SELECT 1`.then(
        () => true,
        () => false,
      ),
      this.paperEditor.isHealthy(),
    ]);
    return {
      status: database && paperEditor ? "ok" : "down",
      checks: { database: database ? "ok" : "down", paperEditor: paperEditor ? "ok" : "down" },
    };
  }
}
