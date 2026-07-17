import { defineConfig } from "tsup"

// @liquidify/react — every public control is a client component. esbuild drops
// any in-bundle `"use client"`, so the directive is stamped post-build
// (scripts/build/add-use-client.mjs) onto the index entry — the RSC client
// boundary a consumer's Server Component import checks (ADR-0013/D5).
// react/react-dom are peers; @liquidify/* (glass, tokens) stay external so the
// workspace graph resolves at the consumer, not inlined.
//
// `story-kit` is dev-only Storybook chrome (LQ-audit P0.B2 / public_export_
// allowlist) — imported by `*.stories.tsx` via relative path, never through
// the package entry point, so it is intentionally NOT a build entry here and
// never ships in `dist` / the published tarball.
// Per-component subpath entries (LQ-audit Phase 4 · §6.7): `@liquidify/react/<name>`
// ships only that component's JS + its composed CSS module, so a single-component
// consumer pays for nothing else. `splitting: false` keeps every entry self-
// contained (shared helpers are duplicated per entry rather than pulled through a
// shared chunk) — the RSC `"use client"` boundary is then stamped onto each entry
// file (never a chunk) by scripts/postbuild/add-use-client.mjs. Keep in lockstep
// with package.json `exports` and src/entries/* (enforced by publint/attw in CI).
const COMPONENT_ENTRIES = [
  "button", "toggle", "slider", "stepper", "icon", "segmented-control", "text-field",
  "progress-indicator", "picker", "text", "sheet", "alert", "action-sheet",
  "context-menu", "empty-state", "gauge", "disclosure-group", "labeled-content",
  "link", "label", "group-box", "form", "divider", "date-picker", "share-link",
  "search-field", "page-control", "banner", "text-editor", "tabs", "dialog",
  "menu", "color-picker",
]

export default defineConfig({
  entry: {
    index: "src/index.ts",
    ...Object.fromEntries(COMPONENT_ENTRIES.map((n) => [`entries/${n}`, `src/entries/${n}.ts`])),
  },
  format: ["esm"],
  target: "es2022",
  outDir: "dist",
  // The production graph keeps one `process.env.NODE_ENV` dev-guard (slot.tsx) so
  // consumer bundlers can dead-code-eliminate it. The strict `typecheck` script
  // still forbids Node globals in authored source; we only widen `types` for the
  // declaration emit so the d.ts program can resolve `process`.
  dts: { compilerOptions: { types: ["react", "react-dom", "node"] } },
  sourcemap: true,
  clean: true,
  splitting: false,
  treeshake: true,
  external: ["react", "react-dom", "react/jsx-runtime", /^@liquidify\//],
})
