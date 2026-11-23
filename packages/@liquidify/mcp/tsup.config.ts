import { defineConfig } from "tsup"
export default defineConfig({
  entry: ["src/catalog.ts", "src/server.ts", "src/cli.ts"],
  format: ["esm"],
  dts: false,
  clean: true,
  target: "node22",
  splitting: false,
})
