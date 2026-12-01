import { describe, expect, it } from "vitest"

/**
 * Per-component subpath entries (LQ-audit Phase 4 · §6.7).
 *
 * Each `src/entries/<name>.ts` barrel ships one component's CSS module(s) plus
 * a `export * from "../components/<name>/<name>"`. This suite loads every entry
 * and asserts the contract the barrels exist to uphold:
 *
 *   1. the barrel re-exports a non-empty runtime surface — a broken `export *`
 *      target would import clean but expose nothing;
 *   2. the barrel is a FAITHFUL re-export of its component module: the set of
 *      runtime bindings the entry exposes equals the set the underlying
 *      `../components/<name>/<name>` module exposes — the subpath entry neither
 *      drops nor invents a binding relative to its source.
 *
 * Importing the entries also executes their side-effecting `import "..css"`
 * lines (Vitest resolves CSS to an inert module), so the barrels' full body is
 * exercised by real assertions rather than a bare smoke import.
 */

// Eagerly load every entry barrel except this test file itself. Keys are the
// barrels' relative paths (e.g. "./button.ts").
const entryModules = import.meta.glob<Record<string, unknown>>("./*.ts", {
  eager: true,
})

// Eagerly load every component-folder module so each entry can be matched to
// the `<name>/<name>` main module it re-exports from.
// The main modules only: exclude the co-located Playwright e2e specs (importing
// one throws outside the Playwright runner), unit tests, and stories.
const componentModules = import.meta.glob<Record<string, unknown>>(
  [
    "../components/*/*.ts",
    "../components/*/*.tsx",
    // `icon` predates the components/ folder and lives at `src/icon.tsx`.
    "../*.tsx",
    "!../components/*/*.e2e.spec.ts",
    "!../components/*/*.test.ts",
    "!../components/*/*.test.tsx",
    "!../components/*/*.stories.tsx",
    "!../*.test.tsx",
    "!../*.stories.tsx",
  ],
  { eager: true },
)

const NESTED_MAIN_RE = /\.\.\/components\/([^/]+)\/([^/.]+)\.tsx?$/
const TOP_LEVEL_RE = /^\.\.\/([^/.]+)\.tsx?$/
const familyModules = import.meta.glob<Record<string, unknown>>("../families/*.ts", { eager: true })

/** The main module a `<stem>` entry re-exports: `<stem>/<stem>` under
 * components/, or the top-level `src/<stem>` (icon), else undefined. */
function mainModuleFor(stem: string): Record<string, unknown> | undefined {
  if (familyModules[`../families/${stem}.ts`]) return familyModules[`../families/${stem}.ts`]
  for (const [path, mod] of Object.entries(componentModules)) {
    const nested = path.match(NESTED_MAIN_RE)
    if (nested && nested[1] === stem && nested[2] === stem) return mod
    const top = path.match(TOP_LEVEL_RE)
    if (top && top[1] === stem) return mod
  }
  return undefined
}

const runtimeKeys = (mod: Record<string, unknown>): string[] =>
  Object.keys(mod)
    .filter((k) => k !== "default")
    .sort()

const entries = Object.entries(entryModules)
  .filter(([path]) => !path.endsWith(".test.ts"))
  .map(([path, mod]) => {
    const stem = path.replace(/^\.\//, "").replace(/\.ts$/, "")
    return { path, stem, mod }
  })

describe("per-component subpath entries", () => {
  it("discovers every entry barrel (sanity: the glob is not empty)", () => {
    // 25 component barrels ship today; guard against a glob that silently
    // matches nothing (which would make the per-entry assertions vacuous).
    expect(entries.length).toBeGreaterThanOrEqual(25)
  })

  for (const { path, stem, mod } of entries) {
    describe(path, () => {
      const entryKeys = runtimeKeys(mod)

      it("re-exports a non-empty runtime surface", () => {
        expect(entryKeys.length).toBeGreaterThan(0)
      })

      it("faithfully re-exports its component module's runtime bindings", () => {
        const source = mainModuleFor(stem)
        expect(source, `no ../components/${stem}/${stem} main module`).toBeDefined()
        expect(entryKeys).toEqual(runtimeKeys(source as Record<string, unknown>))
      })
    })
  }
})
