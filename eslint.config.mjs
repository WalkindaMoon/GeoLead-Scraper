import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      // The standard "fetch on mount, track a loading flag" pattern trips this
      // rule everywhere (admin tables, job-status polling in later phases).
      // No data-fetching library (SWR/react-query) is in the approved stack for
      // v1 — downgrading to a warning rather than special-casing every call site.
      "react-hooks/set-state-in-effect": "warn",
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // workers/scraper is a fully separate project (own tsconfig, own
    // package.json, own lint setup if it ever needs one) — never lint it
    // from the root, same reasoning as tsconfig.json's exclude.
    "workers/**",
  ]),
]);

export default eslintConfig;
