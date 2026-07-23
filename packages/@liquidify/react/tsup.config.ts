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
  // Declarations are emitted by `tsc -p tsconfig.build.json` in the build
  // script, not tsup: TypeScript 7's compiler API is not supported by the
  // rollup-plugin-dts that tsup's `dts` bundler runs on (it throws on the TS7
  // program). tsconfig.build.json widens `types` to include node for the
  // declaration program (slot.tsx's one `process.env.NODE_ENV` dev-guard);
  // the strict `typecheck` script still forbids Node globals in source.
  dts: false,
  sourcemap: true,
  clean: true,
  splitting: false,
  treeshake: true,
  external: ["react", "react-dom", "react/jsx-runtime", /^@liquidify\//],
})
