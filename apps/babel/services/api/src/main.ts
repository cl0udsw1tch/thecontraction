import { createIdentifyCaller } from "@thecontraction/auth/api";
import { createDatabaseClient } from "@thecontraction/babel-db";
import { createApp } from "./app.js";
import { loadConfig } from "./config.js";
import { PaperEditorClient } from "./paper-editor-client.js";

const config = loadConfig();
const database = createDatabaseClient(config.databaseUrl);

const server = createApp(database, new PaperEditorClient(config.paperEditorUrl), createIdentifyCaller(config.access)).listen(config.port, () => {
  console.log(`babel-api listening on :${config.port}`);
});

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, () => {
    server.close(() => {
      void database.$disconnect().finally(() => process.exit(0));
    });
  });
}
