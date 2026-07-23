import { defineConfig } from "tsup"

// @liquidify/motion — framework-agnostic, no client features, pure ESM.
export default defineConfig({
  entry: { index: "src/index.ts" },
  format: ["esm"],
  target: "es2022",
  outDir: "dist",
  // Declarations are emitted by `tsc -p tsconfig.build.json` in the build
  // script, not tsup: TypeScript 7's compiler API is not supported by the
  // rollup-plugin-dts that tsup's `dts` bundler runs on (it throws on the TS7
  // program), so we emit per-file d.ts with the real compiler instead.
  dts: false,
  sourcemap: true,
  clean: true,
  treeshake: true,
})
