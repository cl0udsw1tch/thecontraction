import type { FileStore } from "@thecontraction/file-store";
import express from "express";
import type { Database } from "./database.js";
import { handleError, notFound } from "./errors.js";
import { accessEndpoints } from "./modules/access/access-endpoints.js";
import { AccessRepository } from "./modules/access/access-repository.js";
import { AccessService } from "./modules/access/access-service.js";
import { articlesEndpoints } from "./modules/articles/articles-endpoints.js";
import { ArticlesRepository } from "./modules/articles/articles-repository.js";
import { ArticlesService } from "./modules/articles/articles-service.js";
import { healthEndpoints } from "./modules/health/health-endpoints.js";
import { solutionsEndpoints } from "./modules/solutions/solutions-endpoints.js";
import { SolutionsRepository } from "./modules/solutions/solutions-repository.js";
import { SolutionsService } from "./modules/solutions/solutions-service.js";
import { writingEndpoints } from "./modules/writing/writing-endpoints.js";
import { WritingRepository } from "./modules/writing/writing-repository.js";
import { WritingService } from "./modules/writing/writing-service.js";
import type { PaperEditorClient } from "./paper-editor-client.js";

export interface Dependencies {
  database: Database;
  paperEditor: PaperEditorClient;
  files: FileStore;
  secureCookie: boolean;
}

/**
 * Anybody may read. What only the owner may do is behind `requireOwner`, route by route.
 * There is no CORS header: browsers reach this API only through journal-web, on its own address.
 */
export function createApp({ database, paperEditor, files, secureCookie }: Dependencies) {
  const app = express();
  app.disable("x-powered-by");
  const access = new AccessService(new AccessRepository(database));
  app.use(
    "/api",
    healthEndpoints(database, paperEditor),
    accessEndpoints(access, secureCookie),
    articlesEndpoints(new ArticlesService(new ArticlesRepository(database), paperEditor, files)),
    solutionsEndpoints(new SolutionsService(new SolutionsRepository(database)), access),
    writingEndpoints(new WritingService(new WritingRepository(database), paperEditor, files), access),
  );
  app.use(() => {
    throw notFound();
  });
  app.use(handleError);
  return app;
}
