import type { NextConfig } from "next";

// The MVP is a fully client-rendered app (recipes are bundled, plan/favorites
// live in localStorage), so we ship it as a static export — deployable to any
// static host (GitHub Pages, S3, a CDN) with zero server runtime.
//
// For a GitHub Pages *project* site the app is served from a sub-path, so set
// NEXT_PUBLIC_BASE_PATH (e.g. "/appitte") at build time. Left empty for local
// dev and root-domain hosting.
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";

const nextConfig: NextConfig = {
  output: "export",
  basePath: basePath || undefined,
  assetPrefix: basePath || undefined,
  images: { unoptimized: true },
  // Emit /planner/index.html etc. so static hosts resolve clean URLs.
  trailingSlash: true,
};

export default nextConfig;
