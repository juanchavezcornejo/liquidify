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
  // Declarations are emitted by `tsc -p tsconfig.build.json` in the build
  // script, not tsup: TypeScript 7's compiler API is not supported by the
  // rollup-plugin-dts that tsup's `dts` bundler runs on (it throws on the TS7
  // program), so we emit per-file d.ts with the real compiler instead.
  dts: false,
  sourcemap: true,
  clean: true,
  treeshake: true,
})
