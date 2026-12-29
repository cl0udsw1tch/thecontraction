import { Router } from "express";
import type { Database } from "../../database.js";
import type { PaperEditorClient } from "../../paper-editor-client.js";

export function healthEndpoints(database: Database, paperEditor: PaperEditorClient): Router {
  const router = Router();
  router.get("/health", async (_request, response) => {
    const isUp = await database.$queryRaw`SELECT 1`.then(
      () => true,
      () => false,
    );
    const word = (isOk: boolean) => (isOk ? "ok" : "down");
    // Readers only need the database: the paper editor is for writing, and for images
    response.status(isUp ? 200 : 503).json({ status: word(isUp), checks: { database: word(isUp), paperEditor: word(await paperEditor.isHealthy()) } });
  });
  return router;
}
