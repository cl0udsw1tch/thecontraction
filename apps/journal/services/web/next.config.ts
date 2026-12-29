import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@thecontraction/ui-components", "@thecontraction/paper-reader", "@thecontraction/paper-editor-ui"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
