import type { IdentifyCaller } from "@thecontraction/auth/api";
import type { PrismaClient } from "@thecontraction/babel-db";
import express from "express";
import { handleError, notFound } from "./errors.js";
import { requireUser } from "./modules/access/access.js";
import { foldersEndpoints } from "./modules/folders/folders-endpoints.js";
import { FoldersRepository } from "./modules/folders/folders-repository.js";
import { FoldersService } from "./modules/folders/folders-service.js";
import { healthEndpoints } from "./modules/health/health-endpoints.js";
import { HealthService } from "./modules/health/health-service.js";
import { papersEndpoints } from "./modules/papers/papers-endpoints.js";
import { PapersRepository } from "./modules/papers/papers-repository.js";
import { PapersService } from "./modules/papers/papers-service.js";
import { searchEndpoints } from "./modules/search/search-endpoints.js";
import { SearchRepository } from "./modules/search/search-repository.js";
import { SearchService } from "./modules/search/search-service.js";
import type { PaperEditorClient } from "./paper-editor-client.js";

/**
 * Everything but the health check is only for the users on the list.
 * There is no CORS header: browsers reach this API only through babel-web, on its own address.
 */
export function createApp(database: PrismaClient, paperEditor: PaperEditorClient, identify: IdentifyCaller) {
  const app = express();
  app.disable("x-powered-by");
  const folders = new FoldersService(new FoldersRepository(database));
  app.use(
    "/api",
    healthEndpoints(new HealthService(database, paperEditor)),
    requireUser(identify),
    foldersEndpoints(folders),
    searchEndpoints(new SearchService(paperEditor, new SearchRepository(database))), // before /papers/:id
    papersEndpoints(new PapersService(paperEditor, new PapersRepository(database), folders), paperEditor),
  );
  app.use(() => {
    throw notFound();
  });
  app.use(handleError);
  return app;
}
