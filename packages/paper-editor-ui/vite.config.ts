import tailwind from "@tailwindcss/postcss";
import { defineConfig } from "vite";

/** Only for the development page in `dev/`. Apps use the source directly. */
export default defineConfig({
  root: "dev",
  server: {
    port: 5120,
    strictPort: true,
    // papers.html saves through paper-editor-api, as an app's own server would
    proxy: { "/api": { target: "http://127.0.0.1:5110", rewrite: (path) => path.replace(/^\/api/, "") } },
  },
  css: { postcss: { plugins: [tailwind()] } },
});
