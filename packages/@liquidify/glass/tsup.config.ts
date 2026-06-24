import { defineConfig } from "tsup"

// @liquidify/glass — the whole engine is a client-rendering surface, so the
// published bundle is marked a React Server Components client boundary. esbuild
// hoists imports above any in-bundle `"use client"` and drops it, so the directive
// is stamped post-build (scripts/build/add-use-client.mjs) onto the single entry —
// the reliable seam that lets `<Theme>/<Material>/useGlass` import cleanly into an
// RSC tree (ADR-0013/D5). react/react-dom are peers; @liquidify/motion stays
// external so the workspace graph resolves at the consumer, not inlined.
export default defineConfig({
  entry: { index: "src/index.ts" },
  format: ["esm"],
  target: "es2022",
  outDir: "dist",
  dts: true,
  sourcemap: true,
  clean: true,
  splitting: false,
  treeshake: true,
  external: ["react", "react-dom", "react/jsx-runtime", /^@liquidify\//],
})
