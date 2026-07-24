import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"

// Minimal, real Vite build of a clean consumer app against the PACKED
// @liquidify/* tarballs (installed as file: deps by the checker, never the
// workspace source) — proves tree-shaking/CSS/ESM resolution as an actual
// npm/pnpm consumer would experience them, not the monorepo's own tooling.
export default defineConfig({
  plugins: [react()],
  build: {
    // Deterministic asset names so the checker can find the CSS/JS bundles
    // without globbing content hashes.
    rollupOptions: {
      output: {
        entryFileNames: "assets/entry.js",
        chunkFileNames: "assets/chunk-[name].js",
        assetFileNames: "assets/[name][extname]",
      },
    },
  },
})
