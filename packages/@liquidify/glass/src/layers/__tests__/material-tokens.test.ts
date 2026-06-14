import { existsSync, readFileSync } from "node:fs"
import { resolve } from "node:path"
import { describe, expect, it } from "vitest"

const REPO_ROOT = resolve(__dirname, "../../../../../..")
// LQ-518 (D6/ADR-0010): the scale is frosted/regular/clear — the accessible
// tier, the default, and the showpiece. All platforms share the same 3.
const IOS_TIERS = ["frosted", "regular", "clear"] as const
const MACOS_TIERS = ["frosted", "regular", "clear"] as const

function loadMaterial(platform: string) {
  const path = resolve(REPO_ROOT, `packages/@liquidify/tokens/src/raw/${platform}/material.json`)
  return JSON.parse(readFileSync(path, "utf8"))
}

describe("raw material.json schema", () => {
  it("ios has all 3 base materials with light and dark fills + backdropBlur", () => {
    const data = loadMaterial("ios")
    for (const tier of IOS_TIERS) {
      expect(data.material[tier]).toBeDefined()
      expect(Array.isArray(data.material[tier].light.fills)).toBe(true)
      expect(data.material[tier].light.fills.length).toBeGreaterThan(0)
      expect(typeof data.material[tier].light.backdropBlur).toBe("string")
      expect(data.material[tier].light.backdropBlur).toMatch(/^\d+px$/)
      expect(Array.isArray(data.material[tier].dark.fills)).toBe(true)
      expect(data.material[tier].dark.fills.length).toBeGreaterThan(0)
      expect(data.material[tier].dark.backdropBlur).toMatch(/^\d+px$/)
      for (const fill of data.material[tier].light.fills) {
        expect(fill).toMatch(/^(rgba?\(|#[0-9a-fA-F])/)
      }
      for (const fill of data.material[tier].dark.fills) {
        expect(fill).toMatch(/^(rgba?\(|#[0-9a-fA-F])/)
      }
    }
  })

  it("ios has vibrant fills and labels for light and dark", () => {
    const data = loadMaterial("ios")
    const tiers = ["primary", "secondary", "tertiary"] as const
    const labelTiers = ["primary", "secondary", "tertiary", "quaternary"] as const
    for (const scheme of ["light", "dark"] as const) {
      for (const tier of tiers) {
        expect(typeof data.vibrant.fills[scheme][tier]).toBe("string")
      }
      for (const tier of labelTiers) {
        expect(typeof data.vibrant.labels[scheme][tier]).toBe("string")
      }
    }
  })

  it("ipados is identical to ios material and vibrant data", () => {
    const ios = loadMaterial("ios")
    const ipados = loadMaterial("ipados")
    expect(JSON.stringify(ipados.material)).toBe(JSON.stringify(ios.material))
    expect(JSON.stringify(ipados.vibrant)).toBe(JSON.stringify(ios.vibrant))
  })

  it("macos has all 3 base materials with no chrome or vibrant", () => {
    const data = loadMaterial("macos")
    for (const tier of MACOS_TIERS) {
      expect(data.material[tier]).toBeDefined()
      expect(Array.isArray(data.material[tier].light.fills)).toBe(true)
      expect(data.material[tier].light.backdropBlur).toMatch(/^\d+px$/)
      expect(data.material[tier].dark.backdropBlur).toMatch(/^\d+px$/)
      for (const fill of data.material[tier].light.fills) {
        expect(fill).toMatch(/^(rgba?\(|#[0-9a-fA-F])/)
      }
      for (const fill of data.material[tier].dark.fills) {
        expect(fill).toMatch(/^(rgba?\(|#[0-9a-fA-F])/)
      }
    }
    expect(data.material.chrome).toBeUndefined()
    expect(data.vibrant).toBeUndefined()
  })
})

describe("material-tokens.generated.ts", () => {
  const GEN_TS = resolve(REPO_ROOT, "packages/@liquidify/glass/src/layers/generated/material-tokens.generated.ts")

  it("file exists (run node scripts/codegen/material-tokens.mjs to generate)", () => {
    expect(existsSync(GEN_TS)).toBe(true)
  })

  it("exports IOS_MATERIAL_TOKENS only — no per-platform variants (ADR-0014)", () => {
    const src = readFileSync(GEN_TS, "utf8")
    expect(src).toContain("export const IOS_MATERIAL_TOKENS")
    expect(src).not.toContain("MACOS_MATERIAL_TOKENS")
    expect(src).not.toContain("IPADOS_MATERIAL_TOKENS")
    expect(src).not.toContain("MATERIAL_TOKENS_BY_PLATFORM")
    expect(src).not.toContain("MaterialTokenPlatform")
  })

  it("exports IOS_VIBRANT_TOKENS", () => {
    const src = readFileSync(GEN_TS, "utf8")
    expect(src).toContain("export const IOS_VIBRANT_TOKENS")
  })

  it("IOS_MATERIAL_TOKENS has all 3 base materials and none of the old tiers", () => {
    const src = readFileSync(GEN_TS, "utf8")
    const iosBlock = src.slice(src.indexOf("IOS_MATERIAL_TOKENS"), src.indexOf("IOS_VIBRANT_TOKENS"))
    for (const tier of ["frosted", "regular", "clear"]) {
      expect(iosBlock).toContain(`${tier}:`)
    }
    for (const gone of ["ultrathin:", "ultrathick:", "thick:", "chrome:", "medium:"]) {
      expect(iosBlock).not.toContain(gone)
    }
  })
})

describe("material-tokens.generated.css", () => {
  const GEN_CSS = resolve(REPO_ROOT, "packages/@liquidify/glass/src/layers/generated/material-tokens.generated.css")

  it("file exists (run node scripts/codegen/material-tokens.mjs to generate)", () => {
    expect(existsSync(GEN_CSS)).toBe(true)
  })

  it("has :root fallback block with --lq-glass-material-blur and --lq-glass-fill-0", () => {
    const css = readFileSync(GEN_CSS, "utf8")
    expect(css).toContain("--lq-glass-material-blur:")
    expect(css).toContain("--lq-glass-fill-0:")
  })

  it(":root fallback has iOS regular blur (2px) and light fill baseline", () => {
    const css = readFileSync(GEN_CSS, "utf8")
    // iOS regular is the single baseline (ADR-0014). LQ-523: blur is MODEST —
    // Apple's frost is mostly the white veil; Regular's veil carries the
    // separation so the blur eases to 2px without losing the frost.
    expect(css).toContain("--lq-glass-material-blur: 2px")
    expect(css).toContain("--lq-glass-fill-0: light-dark(")
  })

  it("scopes material tokens to the per-surface attribute, no platform root (ADR-0014)", () => {
    // Material is a *per-surface* property: `data-glass-material` lands on the
    // glass element (button). There is a single iOS variant (ADR-0014), so there
    // is no document-root platform scope — the selector is the surface attribute
    // alone, overriding the :root fallback by source order.
    const css = readFileSync(GEN_CSS, "utf8")
    const tiers = ["frosted", "regular", "clear"]
    for (const tier of tiers) {
      expect(css).toContain(`[data-glass-material="${tier}"] {`)
    }
    expect(css).not.toContain("data-platform")
  })

  it("uses light-dark() for scheme-adaptive fills", () => {
    const css = readFileSync(GEN_CSS, "utf8")
    expect(css).toContain("light-dark(")
  })

  it("has vibrant fill and label vars at :root (ADR-0014)", () => {
    const css = readFileSync(GEN_CSS, "utf8")
    expect(css).toContain("--lq-vibrant-fill-primary:")
    expect(css).toContain("--lq-vibrant-label-primary:")
  })

  it("playground CSS is byte-identical to glass CSS", () => {
    const PG_CSS = resolve(REPO_ROOT, "apps/playground/src/lab/generated/material-tokens.generated.css")
    const glassCss = readFileSync(GEN_CSS, "utf8")
    const playgroundCss = readFileSync(PG_CSS, "utf8")
    expect(playgroundCss).toBe(glassCss)
  })
})
