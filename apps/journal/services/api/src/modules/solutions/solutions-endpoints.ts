import type { IdentifyCaller } from "@thecontraction/auth/api";
import { solutionInputSchema } from "@thecontraction/journal-contracts";
import express, { Router } from "express";
import { parse, pathId } from "../../errors.js";
import { requireOwner } from "../access/access-endpoints.js";
import type { SolutionsService } from "./solutions-service.js";

export function solutionsEndpoints(service: SolutionsService, identify: IdentifyCaller): Router {
  const router = Router();
  const owner = requireOwner(identify);
  const json = express.json({ limit: "1mb" });

  router.get("/solutions", async (_request, response) => {
    response.json({ solutions: await service.list() });
  });
  router.get("/solutions/:slug", async (request, response) => {
    response.json(await service.get(request.params.slug));
  });
  router.post("/solutions", owner, json, async (request, response) => {
    response.status(201).json(await service.create(parse(solutionInputSchema, request.body)));
  });
  router.put("/solutions/:id", owner, json, async (request, response) => {
    response.json(await service.change(pathId(request.params.id), parse(solutionInputSchema, request.body)));
  });
  router.delete("/solutions/:id", owner, async (request, response) => {
    await service.delete(pathId(request.params.id));
    response.status(204).end();
  });
  return router;
}
