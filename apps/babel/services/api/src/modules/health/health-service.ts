import type { HealthResponse } from "@thecontraction/babel-contracts";
import type { PrismaClient } from "@thecontraction/babel-db";
import type { RendererClient } from "../render/renderer-client.js";

export class HealthService {
  constructor(
    private readonly database: PrismaClient,
    private readonly renderer: RendererClient,
  ) {}

  async check(): Promise<HealthResponse> {
    const [databaseUp, rendererUp] = await Promise.all([
      this.database.$queryRaw`SELECT 1`.then(
        () => true,
        () => false,
      ),
      this.renderer.isHealthy(),
    ]);
    const checks = {
      database: databaseUp ? ("ok" as const) : ("down" as const),
      paperRenderer: rendererUp ? ("ok" as const) : ("down" as const),
    };
    return { status: databaseUp && rendererUp ? "ok" : "down", checks };
  }
}
