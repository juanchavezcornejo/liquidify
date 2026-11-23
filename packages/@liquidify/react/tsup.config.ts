import { readdirSync } from "node:fs"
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
// Derived from the src/entries/ directory so a newly wired component can never
// silently miss the build (the hand-list drifted: popover/tooltip/combobox were
// wired in exports but absent here, and publint caught the hole only at pack
// time). Every src/entries/<name>.ts IS a public subpath by construction —
// package_export_map / publint keep the exports map honest.
const COMPONENT_ENTRIES = readdirSync(new URL("src/entries", import.meta.url), { withFileTypes: true })
  .filter((d) => d.isFile() && d.name.endsWith(".ts") && !d.name.endsWith(".test.ts"))
  .map((d) => d.name.replace(/\.ts$/, ""))
  .sort()

export default defineConfig({
  entry: {
    index: "src/index.ts",
    "highlighting/shiki": "src/highlighting/shiki.ts",
    ...Object.fromEntries(COMPONENT_ENTRIES.map((n) => [`entries/${n}`, `src/entries/${n}.ts`])),
  },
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
  external: [/^shiki(?:\/|$)/, "react", "react-dom", "react/jsx-runtime", /^@liquidify\//],
})
