import { defineConfig } from "tsup"

// @liquidify/tokens — pure, framework-agnostic. The Style Dictionary build
// (build.mjs) emits the CSS/JSON/TS token artefacts under build/web; tsup compiles
// the package's TypeScript entries (the index barrel + the Tailwind preset) to ESM
// + d.ts. No client features, no React.
export default defineConfig({
  entry: { index: "src/index.ts", "tailwind-preset": "src/tailwind-preset.ts" },
  format: ["esm"],
  target: "es2022",
  outDir: "dist",
  dts: true,
  sourcemap: true,
  clean: true,
  treeshake: true,
})
