import { changePaperSchema, createPaperSchema } from "@thecontraction/babel-contracts";
import express, { Router, type Response } from "express";
import { parse, pathId } from "../../errors.js";
import { callerId } from "../access/access.js";
import type { Forwarded, PaperEditorClient } from "../../paper-editor-client.js";
import type { PapersService } from "./papers-service.js";

export function papersEndpoints(service: PapersService, paperEditor: PaperEditorClient): Router {
  const router = Router();
  const json = express.json();

  router.get("/papers", async (_request, response) => {
    response.json({ papers: await service.list(callerId(response)) });
  });
  router.post("/papers", json, async (request, response) => {
    response.status(201).json(await service.create(callerId(response), parse(createPaperSchema, request.body)));
  });
  router.patch("/papers/:id", json, async (request, response) => {
    await service.change(callerId(response), pathId(request.params.id), parse(changePaperSchema, request.body));
    response.status(204).end();
  });
  router.delete("/papers/:id", async (request, response) => {
    await service.delete(callerId(response), pathId(request.params.id));
    response.status(204).end();
  });

  // Opening and saving a paper and its images is the paper editor's work: it checks these and answers. It has the same limit
  const body = express.raw({ type: () => true, limit: "10mb" });
  const send = (response: Response, answer: Forwarded) => response.status(answer.status).set(answer.headers).send(answer.body);
  const bytes = (value: unknown) => (Buffer.isBuffer(value) ? new Uint8Array(value) : undefined);

  router.get("/papers/:id", async (request, response) => {
    send(response, await paperEditor.forward(callerId(response), `/papers/${pathId(request.params.id)}`));
  });
  router.put("/papers/:id", body, async (request, response) => {
    send(response, await paperEditor.forward(callerId(response), `/papers/${pathId(request.params.id)}`, "PUT", request.headers["content-type"], bytes(request.body)));
  });
  router.get("/papers/:id/images/:file", async (request, response) => {
    send(response, await paperEditor.forward(callerId(response), `/papers/${pathId(request.params.id)}/images/${encodeURIComponent(request.params.file)}`));
  });
  router.post("/papers/:id/images", body, async (request, response) => {
    const name = typeof request.query.name === "string" ? request.query.name : "";
    const path = `/papers/${pathId(request.params.id)}/images?${new URLSearchParams({ name })}`;
    send(response, await paperEditor.forward(callerId(response), path, "POST", request.headers["content-type"], bytes(request.body)));
  });
  return router;
}
