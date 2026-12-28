import express, { type ErrorRequestHandler } from "express";
import type { Config } from "./config.js";
import type { Renderer } from "./renderers/renderer.js";
import { renderRequestSchema, type HealthResponse, type RenderResponse } from "./wire.js";

export function createApp(config: Config, renderers: Map<string, Renderer>) {
  const app = express();
  app.disable("x-powered-by");
  app.use(express.json({ limit: `${config.maxRequestMegabytes}mb` }));

  app.get("/health", (_request, response) => {
    const body: HealthResponse = { status: "ok", renderers: [...renderers.keys()] };
    response.json(body);
  });

  app.post("/renders", async (request, response) => {
    const parsed = renderRequestSchema.safeParse(request.body);
    if (!parsed.success) {
      response.status(400).json({ error: "invalid_request", issues: parsed.error.issues });
      return;
    }
    const { entry, format, files } = parsed.data;
    const rendererName = parsed.data.renderer ?? config.defaultRenderer;
    const renderer = renderers.get(rendererName);
    if (!renderer) {
      response.status(400).json({ error: "unknown_renderer", renderer: rendererName, available: [...renderers.keys()] });
      return;
    }

    const output = await renderer.render({
      entry,
      format,
      files: files.map((file) => ({ path: file.path, content: Buffer.from(file.contentBase64, "base64") })),
    });
    const body: RenderResponse = {
      ok: output.ok,
      log: output.log,
      artifacts: output.artifacts.map((artifact) => ({
        kind: artifact.kind,
        name: artifact.name,
        mime: artifact.mime,
        contentBase64: artifact.content.toString("base64"),
      })),
    };
    response.json(body);
  });

  const handleError: ErrorRequestHandler = (error, _request, response, _next) => {
    const status = typeof error?.status === "number" ? error.status : 500;
    if (status >= 500) console.error(error);
    response.status(status).json({ error: status >= 500 ? "internal_error" : "bad_request" });
  };
  app.use(handleError);

  return app;
}
