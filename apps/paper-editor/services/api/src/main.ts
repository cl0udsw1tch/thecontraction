import { createFileStore } from "@thecontraction/file-store";
import { createApp } from "./app.js";
import { loadConfig } from "./config.js";
import { createDatabase } from "./database.js";

const config = loadConfig();
const database = createDatabase(config.databaseUrl);
const server = createApp(database, createFileStore(config.images)).listen(config.port, () => {
  console.log(`paper-editor-api listening on :${config.port}`);
});

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, () => {
    server.close(() => {
      void database.$disconnect().finally(() => process.exit(0));
    });
  });
}
