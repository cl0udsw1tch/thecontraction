import { createApp } from "./app.js";
import { loadConfig } from "./config.js";
import { createRendererRegistry } from "./renderers/registry.js";

const config = loadConfig();
const renderers = createRendererRegistry();
if (!renderers.has(config.defaultRenderer)) {
  throw new Error(`PAPER_RENDERER_DEFAULT_RENDERER is "${config.defaultRenderer}", which is not one of: ${[...renderers.keys()].join(", ")}`);
}

const server = createApp(config, renderers).listen(config.port, () => {
  console.log(`paper-renderer-api listening on :${config.port} (renderers: ${[...renderers.keys()].join(", ")})`);
});

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, () => server.close(() => process.exit(0)));
}
