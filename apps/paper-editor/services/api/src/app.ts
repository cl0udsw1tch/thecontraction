import type { FileStore } from "@thecontraction/file-store";
import express from "express";
import type { Database } from "./database.js";
import { handleError, notFound } from "./errors.js";
import { healthEndpoints } from "./modules/health/health-endpoints.js";
import { imagesEndpoints } from "./modules/images/images-endpoints.js";
import { ImagesRepository } from "./modules/images/images-repository.js";
import { ImagesService } from "./modules/images/images-service.js";
import { papersEndpoints } from "./modules/papers/papers-endpoints.js";
import { PapersRepository } from "./modules/papers/papers-repository.js";
import { PapersService } from "./modules/papers/papers-service.js";

/**
 * There is no login and, on purpose, no CORS header: only other servers call this API, never a browser.
 * Every request that changes something needs a content type or method that a web page can't send without CORS.
 */
export function createApp(database: Database, files: FileStore) {
  const images = new ImagesService(new ImagesRepository(database), files);
  const app = express();
  app.disable("x-powered-by");
  app.use(healthEndpoints(database));
  app.use(papersEndpoints(new PapersService(new PapersRepository(database), images)));
  app.use(imagesEndpoints(images));
  app.use(() => {
    throw notFound();
  });
  app.use(handleError);
  return app;
}
