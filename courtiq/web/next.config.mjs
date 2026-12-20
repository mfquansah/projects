/** Static export: the app is deployable as static assets. Game data lives in public/games (gitignored while rights are unresolved). */
const nextConfig = { output: "export", images: { unoptimized: true }, trailingSlash: true };
export default nextConfig;
