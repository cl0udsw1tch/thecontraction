import { paperSchema } from "@thecontraction/paper-contracts";
import express, { Router } from "express";
import { z } from "zod";
import { paperId, parse } from "../../errors.js";
import type { PapersService } from "./papers-service.js";

const appSchema = z
  .string()
  .max(50)
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "App names are lowercase letters, digits and hyphens");
const appsSchema = z
  .array(appSchema)
  .max(20)
  .refine((apps) => new Set(apps).size === apps.length, "Apps must not repeat");

const listQuery = z.object({ app: appSchema.optional(), tag: z.string().max(100).optional() });
const createBody = z.strictObject({ apps: appsSchema, paper: z.unknown().optional() });
const saveBody = z.strictObject({ revision: z.int().positive(), paper: z.unknown() });
const changeBody = z.strictObject({ apps: appsSchema });
const parsePaper = (value: unknown) => parse(paperSchema, value, "invalid_paper");

export function papersEndpoints(service: PapersService): Router {
  const router = Router();
  const json = express.json({ limit: "10mb" });

  router.get("/papers", async (request, response) => {
    response.json({ papers: await service.list(parse(listQuery, request.query)) });
  });

  router.post("/papers", json, async (request, response) => {
    const { apps, paper } = parse(createBody, request.body);
    response.status(201).json(await service.create(apps, paper === undefined ? undefined : parsePaper(paper)));
  });

  router.get("/papers/:id", async (request, response) => {
    response.json(await service.get(paperId(request.params.id)));
  });

  router.put("/papers/:id", json, async (request, response) => {
    const id = paperId(request.params.id);
    const { revision, paper } = parse(saveBody, request.body);
    response.json(await service.save(id, revision, parsePaper(paper)));
  });

  router.patch("/papers/:id", json, async (request, response) => {
    const id = paperId(request.params.id);
    response.json(await service.setApps(id, parse(changeBody, request.body).apps));
  });

  router.delete("/papers/:id", async (request, response) => {
    await service.delete(paperId(request.params.id));
    response.status(204).end();
  });

  return router;
}
