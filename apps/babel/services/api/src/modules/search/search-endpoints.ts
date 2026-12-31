import { Router } from "express";
import { z } from "zod";
import { parse } from "../../errors.js";
import { callerId } from "../access/access.js";
import type { SearchService } from "./search-service.js";

const querySchema = z.object({ q: z.string().max(200) });

export function searchEndpoints(service: SearchService): Router {
  const router = Router();
  router.get("/papers/search", async (request, response) => {
    response.json({ results: await service.search(callerId(response), parse(querySchema, request.query).q) });
  });
  return router;
}
