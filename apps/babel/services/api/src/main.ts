import { createDatabaseClient } from "@thecontraction/babel-db";
import { createApp } from "./app.js";
import { loadConfig } from "./config.js";
import { HealthService } from "./modules/health/health-service.js";
import { RendererClient } from "./modules/render/renderer-client.js";

const config = loadConfig();
const database = createDatabaseClient(config.databaseUrl);
const renderer = new RendererClient(config.paperRendererUrl);

const app = createApp(config, { health: new HealthService(database, renderer) });
const server = app.listen(config.port, () => {
  console.log(`babel-api listening on :${config.port}`);
});

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, () => {
    server.close(() => {
      void database.$disconnect().finally(() => process.exit(0));
    });
  });
}
