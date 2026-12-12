import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The queue, Today view, and webhooks are per-business live data.
  // Cache Components would freeze that data at build time.
  devIndicators: false,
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
