import { createIdentifyCaller } from "@thecontraction/auth/api";
import { createFileStore } from "@thecontraction/file-store";
import { createApp } from "./app.js";
import { loadConfig } from "./config.js";
import { createDatabase } from "./database.js";
import { PaperEditorClient } from "./paper-editor-client.js";

const config = loadConfig();
const database = createDatabase(config.databaseUrl);
const app = createApp({
  database,
  paperEditor: new PaperEditorClient(config.paperEditorUrl),
  files: createFileStore(config.files),
  identify: createIdentifyCaller(config.access),
});
const server = app.listen(config.port, () => {
  console.log(`journal-api listening on :${config.port}`);
});

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, () => {
    server.close(() => {
      void database.$disconnect().finally(() => process.exit(0));
    });
  });
}
