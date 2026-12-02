import type { NextConfig } from "next";

// cacheComponents intentionally OFF: keeps the classic caching model so
// `export const dynamic = "force-dynamic"` works in route handlers (hackathon simplicity).
const nextConfig: NextConfig = {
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
