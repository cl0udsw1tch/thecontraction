import { Router } from "express";
import type { Database } from "../../database.js";

export function healthEndpoints(database: Database): Router {
  const router = Router();
  router.get("/health", async (_request, response) => {
    const up = await database.$queryRaw`SELECT 1`.then(
      () => true,
      () => false,
    );
    response.status(up ? 200 : 503).json({ status: up ? "ok" : "down", checks: { database: up ? "ok" : "down" } });
  });
  return router;
}
