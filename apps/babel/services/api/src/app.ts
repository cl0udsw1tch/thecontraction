import express, { type ErrorRequestHandler } from "express";
import type { Config } from "./config.js";
import { healthEndpoints } from "./modules/health/health-endpoints.js";
import type { HealthService } from "./modules/health/health-service.js";

export interface Services {
  health: HealthService;
}

export function createApp(config: Config, services: Services) {
  const app = express();
  app.disable("x-powered-by");
  app.use(express.json({ limit: "10mb" }));

  // babel-web talks to this API from the browser, so allow its origin (credentials come with auth, milestone 1).
  app.use((request, response, next) => {
    response.setHeader("Access-Control-Allow-Origin", config.webOrigin);
    response.setHeader("Access-Control-Allow-Credentials", "true");
    response.setHeader("Access-Control-Allow-Headers", "content-type");
    response.setHeader("Access-Control-Allow-Methods", "GET,POST,PUT,PATCH,DELETE,OPTIONS");
    response.setHeader("Vary", "Origin");
    if (request.method === "OPTIONS") {
      response.status(204).end();
      return;
    }
    next();
  });

  app.use("/api", healthEndpoints(services.health));

  const handleError: ErrorRequestHandler = (error, _request, response, _next) => {
    const status = typeof error?.status === "number" ? error.status : 500;
    if (status >= 500) console.error(error);
    response.status(status).json({ error: status >= 500 ? "internal_error" : "bad_request" });
  };
  app.use(handleError);

  return app;
}
