/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Compile to a fully static HTML/CSS/JS bundle in /out. No Node.js runtime
  // required in production — output can be served from any static host
  // (Azure Static Web Apps, IIS, CDN, etc.) per IT review.
  output: "export",
  // Static export emits per-route HTML. Trailing slashes keep routes
  // self-contained as directories (e.g. /requests/detail/index.html), which
  // some static hosts (notably IIS) prefer.
  trailingSlash: true,
  // next/image's default loader requires a Node.js runtime. Disable optimization
  // so the build doesn't fail on static export. We're not using <Image /> today,
  // but this guards against accidental adoption later breaking the static build.
  images: { unoptimized: true },
};

module.exports = nextConfig;
