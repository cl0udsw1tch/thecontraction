import type { IdentifyCaller } from "@thecontraction/auth/api";
import { articleDetailsSchema, createArticleSchema } from "@thecontraction/journal-contracts";
import express, { Router, type Request, type Response } from "express";
import { parse, pathId } from "../../errors.js";
import { callerId, requireWriter } from "../access/access-endpoints.js";
import type { WritingService } from "./writing-service.js";

export function writingEndpoints(service: WritingService, identify: IdentifyCaller): Router {
  const router = Router();
  const json = express.json();
  router.use("/writing", requireWriter(identify));

  router.get("/writing", async (_request, response) => {
    response.json({ articles: await service.list(callerId(response)) });
  });
  router.post("/writing", json, async (request, response) => {
    response.status(201).json(await service.create(callerId(response), parse(createArticleSchema, request.body)));
  });
  router.get("/writing/:id", async (request, response) => {
    response.json(await service.get(callerId(response), pathId(request.params.id)));
  });
  router.patch("/writing/:id", json, async (request, response) => {
    await service.change(callerId(response), pathId(request.params.id), parse(articleDetailsSchema, request.body));
    response.status(204).end();
  });
  router.delete("/writing/:id", async (request, response) => {
    await service.delete(callerId(response), pathId(request.params.id));
    response.status(204).end();
  });
  router.put("/writing/:id/published", async (request, response) => {
    await service.publish(callerId(response), pathId(request.params.id));
    response.status(204).end();
  });
  router.delete("/writing/:id/published", async (request, response) => {
    await service.takeDown(callerId(response), pathId(request.params.id));
    response.status(204).end();
  });

  // Opening and saving the text and its images is the paper editor's work: it checks these and answers. It has the same limit
  const body = express.raw({ type: () => true, limit: "10mb" });
  const pass = async (request: Request, response: Response, path: string) => {
    const content = Buffer.isBuffer(request.body) ? new Uint8Array(request.body) : undefined;
    const answer = await service.forward(callerId(response), pathId(request.params.id), path, request.method, request.headers["content-type"], content);
    response.status(answer.status).set(answer.headers).send(answer.body);
  };
  router.get("/writing/:id/paper", (request, response) => pass(request, response, ""));
  router.put("/writing/:id/paper", body, (request, response) => pass(request, response, ""));
  router.get("/writing/:id/images/:file", (request, response) => pass(request, response, `/images/${encodeURIComponent(request.params.file)}`));
  router.post("/writing/:id/images", body, (request, response) => {
    const name = typeof request.query.name === "string" ? request.query.name : "";
    return pass(request, response, `/images?${new URLSearchParams({ name })}`);
  });
  return router;
}
