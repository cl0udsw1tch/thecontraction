import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@thecontraction/auth", "@thecontraction/ui-components", "@thecontraction/paper-reader", "@thecontraction/paper-editor-ui"],
  experimental: {
    // proxy.ts makes Next.js keep only this much of a body. The API takes 10 MB, and has to see that a larger one is too large
    proxyClientMaxBodySize: "11mb",
    // With it, a page can reload over and over after the development server restarts ("HMR hash mismatch", Next.js 16.4.6)
    turbopackFileSystemCacheForDev: false,
  },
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
