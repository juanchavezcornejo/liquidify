import { defineConfig } from "tsup"
import { copyFileSync } from "node:fs"

// The core entry stays framework-independent; React is an optional subpath.
export default defineConfig({
  entry: { index: "src/index.ts", react: "src/react.ts" },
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
  splitting: true,
  external: ["react", "react-dom", "react/jsx-runtime"],
  onSuccess: async () => { copyFileSync("src/morph.css", "dist/morph.css") },
})
