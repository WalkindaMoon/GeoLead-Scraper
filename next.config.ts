import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // required for the multi-stage Dockerfile (copies .next/standalone)
  output: "standalone",
};

export default nextConfig;
