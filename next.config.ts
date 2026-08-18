import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // required for the multi-stage Dockerfile (copies .next/standalone)
  output: "standalone",
  // exceljs does conditional/dynamic `require()`s internally (optional
  // format/codec support) that the standalone build's file tracer misses,
  // so it was silently absent from .next/standalone/node_modules in prod
  // (confirmed: require.resolve('exceljs') threw MODULE_NOT_FOUND in the
  // deployed container, breaking XLSX export). This tells Next to treat it
  // as an external runtime require and copy the whole package verbatim
  // instead of trying to statically trace its internals.
  serverExternalPackages: ["exceljs"],
};

export default nextConfig;
