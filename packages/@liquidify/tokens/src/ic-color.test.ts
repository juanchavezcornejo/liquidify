import { existsSync, readFileSync } from "node:fs"
import { resolve } from "node:path"
import { describe, expect, it } from "vitest"

const BUILD_ROOT = resolve(__dirname, "../build/web")
const PLATFORMS = ["macos", "ios", "ipados"] as const

/**
 * LQ-534 — every colour token has an increased-contrast (`-ic`) sibling.
 * `<IncreaseContrast>` / `prefers-contrast: more` remaps base colour tokens to
 * these (colours only — never the glass engine). Two naming shapes feed one
 * uniform `-ic` name:
 *   - bare scheme suffix:  `label-primary-light`        → `label-primary-ic-light`
 *   - explicit default:    `system-red-default-light`   → `system-red-ic-light`
 *   - no scheme:           `accent`                     → `accent-ic`
 * Achromatic values (pure white/black, near-black labels) and the glass-tint /
 * background tokens map to themselves; translucent neutrals raise alpha;
 * chromatics use Apple's accessible variants.
 */
function expectedIc(name: string): string {
  if (name.endsWith("-default-light")) return `${name.slice(0, -"-default-light".length)}-ic-light`
  if (name.endsWith("-default-dark")) return `${name.slice(0, -"-default-dark".length)}-ic-dark`
  if (name.endsWith("-light")) return `${name.slice(0, -"-light".length)}-ic-light`
  if (name.endsWith("-dark")) return `${name.slice(0, -"-dark".length)}-ic-dark`
  return `${name}-ic`
}

const isIc = (name: string): boolean => /-ic$|-ic-(light|dark)$/.test(name)

function readVars(platform: string): Map<string, string> {
  const cssPath = resolve(BUILD_ROOT, platform, "variables.css")
  // A missing artifact is a broken build, not a skippable state (audit P0.B3
  // corollary: a partially failed build must not stay green).
  if (!existsSync(cssPath)) {
    throw new Error(`tokens build output missing: ${cssPath} — run 'pnpm --filter @liquidify/tokens build'`)
  }
  const css = readFileSync(cssPath, "utf8")
  const map = new Map<string, string>()
  for (const m of css.matchAll(/--lq-color-([a-z0-9-]+)\s*:\s*([^;]+);/g)) {
    const [, name, value] = m
    if (name && value) map.set(name, value.trim())
  }
  return map
}

describe("Style Dictionary build — increased-contrast (-ic) colour siblings (LQ-534)", () => {
  for (const platform of PLATFORMS) {
    it(`${platform}: every base colour token has an -ic sibling`, () => {
      const vars = readVars(platform)
      const names = [...vars.keys()]
      const icNames = new Set(names.filter(isIc))
      const baseNames = names.filter((n) => !isIc(n))
      const missing = baseNames.filter((b) => !icNames.has(expectedIc(b)))
      expect(missing, `base tokens with no -ic sibling on ${platform}`).toEqual([])
      // Equal counts: each base has exactly one ic, none orphaned.
      expect(icNames.size).toBe(baseNames.length)
    })
  }

  it("chromatics use Apple's accessible variants (accent, destructive)", () => {
    const vars = readVars("ios")
    expect(vars.get("accent-ic")).toBe("#0040dd")
    expect(vars.get("action-destructive-ic")).toBe("#d70015")
    expect(vars.get("on-action-tinted-ic")).toBe("#0040dd")
  })

  it("achromatic labels map to themselves (per platform label colour)", () => {
    const ios = readVars("ios")
    const macos = readVars("macos")
    expect(ios.get("label-primary-ic-light")).toBe(ios.get("label-primary-light"))
    expect(ios.get("label-primary-ic-dark")).toBe(ios.get("label-primary-dark"))
    expect(ios.get("on-action-primary-ic")).toBe(ios.get("on-action-primary"))
    // The macos dir is a byte-identical iOS mirror since ADR-0014 — identity holds.
    expect(macos.get("label-primary-ic-light")).toBe(macos.get("label-primary-light"))
  })

  it("glass-tint stays identical under contrast — a11y never alters the engine (directive 5)", () => {
    for (const platform of PLATFORMS) {
      const vars = readVars(platform)
      expect(vars.get("glass-tint-ic-light"), platform).toBe(vars.get("glass-tint-light"))
      expect(vars.get("glass-tint-ic-dark"), platform).toBe(vars.get("glass-tint-dark"))
      expect(vars.get("glass-tint-accent-ic"), platform).toBe(vars.get("glass-tint-accent"))
    }
  })

  it("translucent neutrals raise alpha (separator, secondary label) for contrast", () => {
    const vars = readVars("ios")
    if (!vars) return
    // 0.14 -> 0.30 separator, 0.6 -> 0.8 secondary label.
    expect(vars.get("separator-ic")).toContain("0.3")
    expect(vars.get("label-secondary-ic-light")).toContain("0.8")
  })
})
