/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Server runtime (was output:"export"). The app now persists to Azure Cosmos
  // DB for MongoDB via /api routes, so it needs a Node.js server, not a static
  // bundle. "standalone" emits a minimal self-contained server (.next/standalone)
  // for a lean container image — see Dockerfile.
  output: "standalone",
  images: { unoptimized: true },
};

module.exports = nextConfig;
