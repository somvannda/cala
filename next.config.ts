import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  experimental: {
    serverActions: {
      bodySizeLimit: "50mb",
    },
  },
  // Allow long-running image generation requests
  serverExternalPackages: [],
};

export default nextConfig;
