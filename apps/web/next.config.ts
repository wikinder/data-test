import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "export",
  // GitHub Pages project sites serve under /<repo>/; the deploy workflow
  // sets BASE_PATH (and NEXT_PUBLIC_BASE_PATH for hand-written links).
  ...(process.env.BASE_PATH ? { basePath: process.env.BASE_PATH } : {}),
  reactStrictMode: true,
  trailingSlash: true,
  images: { unoptimized: true },
  transpilePackages: ["@wikinder/domain"],
};

export default nextConfig;
