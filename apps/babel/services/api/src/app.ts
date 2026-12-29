import type { PrismaClient } from "@thecontraction/babel-db";
import express from "express";
import { handleError, notFound } from "./errors.js";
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
 * There is no login and, on purpose, no CORS header: browsers reach this API only through babel-web, on its own address.
 * Every request that changes something needs a content type or method that another web page can't send without CORS.
 */
export function createApp(database: PrismaClient, paperEditor: PaperEditorClient) {
  const app = express();
  app.disable("x-powered-by");
  const folders = new FoldersService(new FoldersRepository(database));
  app.use(
    "/api",
    healthEndpoints(new HealthService(database, paperEditor)),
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
