import { Router } from "express";
import { z } from "zod";
import { parse } from "../../errors.js";
import type { ArticlesService } from "./articles-service.js";

const querySchema = z.object({ q: z.string().max(200).default("") });

export function articlesEndpoints(service: ArticlesService): Router {
  const router = Router();
  router.get("/articles", async (request, response) => {
    response.json({ articles: await service.list(parse(querySchema, request.query).q) });
  });
  router.get("/articles/:slug", async (request, response) => {
    response.json(await service.get(request.params.slug));
  });
  router.get("/articles/:slug/files/:name", async (request, response) => {
    const { status, headers, body } = await service.file(request.params.slug, request.params.name);
    response.status(status).set(headers).send(body);
  });
  return router;
}
