import type { NextConfig } from "next";

// Fully static, read-only site: no server routes, nothing here can start an agent run.
const nextConfig: NextConfig = { output: "export", images: { unoptimized: true }, trailingSlash: true };
export default nextConfig;
