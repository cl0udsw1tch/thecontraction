import tailwind from "@tailwindcss/postcss";
import { defineConfig } from "vite";

/** Only for the development page in `dev/`. Apps use the source directly. */
export default defineConfig({
  root: "dev",
  server: { port: 5120, strictPort: true },
  css: { postcss: { plugins: [tailwind()] } },
});
