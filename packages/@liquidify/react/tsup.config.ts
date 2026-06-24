import { defineConfig } from "tsup"

// @liquidify/react — every public control is a client component. esbuild drops
// any in-bundle `"use client"`, so the directive is stamped post-build
// (scripts/build/add-use-client.mjs) onto each entry (index + ./story-kit) — the
// RSC client boundary a consumer's Server Component import checks (ADR-0013/D5).
// react/react-dom are peers; @liquidify/* (glass, tokens) stay external so the
// workspace graph resolves at the consumer, not inlined.
export default defineConfig({
  entry: { index: "src/index.ts", "story-kit/index": "src/story-kit/index.ts" },
  format: ["esm"],
  target: "es2022",
  outDir: "dist",
  // The production graph keeps one `process.env.NODE_ENV` dev-guard (slot.tsx) so
  // consumer bundlers can dead-code-eliminate it. The strict `typecheck` script
  // still forbids Node globals in authored source; we only widen `types` for the
  // declaration emit so the d.ts program can resolve `process`.
  dts: { compilerOptions: { types: ["react", "react-dom", "node"] } },
  sourcemap: true,
  clean: true,
  splitting: false,
  treeshake: true,
  external: ["react", "react-dom", "react/jsx-runtime", /^@liquidify\//],
})
