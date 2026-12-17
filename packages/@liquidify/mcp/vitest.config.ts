import { defineConfig } from "vitest/config"
export default defineConfig({
  test: {
    include: ["test/**/*.test.ts"],
    coverage: {
      provider: "v8",
      thresholds: { lines: 100, branches: 90, functions: 100, statements: 100 },
      include: ["src/catalog.ts", "src/documents.ts", "src/load.ts", "src/server.ts"],
      reporter: ["text", "json-summary"],
    },
  },
})
