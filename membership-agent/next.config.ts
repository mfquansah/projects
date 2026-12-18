import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  // The Lab reads saved eval runs from disk; make sure they are packaged with that page on Vercel.
  outputFileTracingIncludes: { "/lab": ["./evals/results/**/*"] },
  partialPrefetching: true,
  // The app moved from / to /app. Keep every old link working (query strings such as ?m= and ?q= carry over).
  async redirects() {
    return [
      { source: "/", has: [{ type: "query", key: "m" }], destination: "/app", permanent: false },
      { source: "/assistant", destination: "/app/assistant", permanent: false },
      { source: "/activity", destination: "/app/activity", permanent: false },
    ];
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
