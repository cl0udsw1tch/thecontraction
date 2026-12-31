import { changeFolderSchema, createFolderSchema } from "@thecontraction/babel-contracts";
import express, { Router } from "express";
import { parse, pathId } from "../../errors.js";
import { callerId } from "../access/access.js";
import type { FoldersService } from "./folders-service.js";

export function foldersEndpoints(service: FoldersService): Router {
  const router = Router();
  const json = express.json();

  router.get("/folders", async (_request, response) => {
    response.json({ folders: await service.list(callerId(response)) });
  });
  router.post("/folders", json, async (request, response) => {
    response.status(201).json(await service.create(callerId(response), parse(createFolderSchema, request.body)));
  });
  router.patch("/folders/:id", json, async (request, response) => {
    response.json(await service.change(callerId(response), pathId(request.params.id), parse(changeFolderSchema, request.body)));
  });
  router.delete("/folders/:id", async (request, response) => {
    await service.delete(callerId(response), pathId(request.params.id));
    response.status(204).end();
  });
  return router;
}
