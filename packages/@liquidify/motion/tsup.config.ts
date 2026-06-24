import { defineConfig } from "tsup"

// @liquidify/motion — framework-agnostic, no client features, pure ESM.
export default defineConfig({
  entry: { index: "src/index.ts" },
  format: ["esm"],
  target: "es2022",
  outDir: "dist",
  dts: true,
  sourcemap: true,
  clean: true,
  treeshake: true,
})
