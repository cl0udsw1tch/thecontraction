import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@thecontraction/ui-components"],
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
