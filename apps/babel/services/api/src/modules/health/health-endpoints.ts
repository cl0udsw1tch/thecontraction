import { Router } from "express";
import type { HealthService } from "./health-service.js";

export function healthEndpoints(service: HealthService): Router {
  const router = Router();
  router.get("/health", async (_request, response) => {
    const result = await service.check();
    response.status(result.status === "ok" ? 200 : 503).json(result);
  });
  return router;
}
