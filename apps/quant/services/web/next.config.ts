import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@thecontraction/ui-components"],
  cacheComponents: true,
  partialPrefetching: true,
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
