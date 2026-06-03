import { existsSync, readFileSync } from "node:fs"
import { resolve } from "node:path"
import { describe, expect, it } from "vitest"

const REPO_ROOT = resolve(__dirname, "../../../../../..")
const IOS_TIERS = ["ultrathin", "thin", "regular", "thick", "chrome"] as const
const MACOS_TIERS = ["ultrathin", "thin", "medium", "thick", "ultrathick"] as const

function loadMaterial(platform: string) {
  const path = resolve(REPO_ROOT, `packages/@liquidify/tokens/src/raw/${platform}/material.json`)
  return JSON.parse(readFileSync(path, "utf8"))
}

describe("raw material.json schema", () => {
  it("ios has all 5 material tiers with light and dark fills + backdropBlur", () => {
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

  it("macos has all 5 material tiers with no chrome or vibrant", () => {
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

  it("exports IOS_MATERIAL_TOKENS, MACOS_MATERIAL_TOKENS, IPADOS_MATERIAL_TOKENS", () => {
    const src = readFileSync(GEN_TS, "utf8")
    expect(src).toContain("export const IOS_MATERIAL_TOKENS")
    expect(src).toContain("export const MACOS_MATERIAL_TOKENS")
    expect(src).toContain("export const IPADOS_MATERIAL_TOKENS")
    expect(src).toContain("export const MATERIAL_TOKENS_BY_PLATFORM")
  })

  it("exports IOS_VIBRANT_TOKENS and IPADOS_VIBRANT_TOKENS", () => {
    const src = readFileSync(GEN_TS, "utf8")
    expect(src).toContain("export const IOS_VIBRANT_TOKENS")
    expect(src).toContain("export const IPADOS_VIBRANT_TOKENS")
  })

  it("IOS_MATERIAL_TOKENS has all 5 iOS tiers", () => {
    const src = readFileSync(GEN_TS, "utf8")
    const iosBlock = src.slice(src.indexOf("IOS_MATERIAL_TOKENS"), src.indexOf("MACOS_MATERIAL_TOKENS"))
    for (const tier of ["ultrathin", "thin", "regular", "thick", "chrome"]) {
      expect(iosBlock).toContain(`${tier}:`)
    }
    expect(iosBlock).not.toContain("ultrathick:")
  })

  it("MACOS_MATERIAL_TOKENS has all 5 macOS tiers and no chrome", () => {
    const src = readFileSync(GEN_TS, "utf8")
    const macosStart = src.indexOf("MACOS_MATERIAL_TOKENS")
    const macosEnd = src.indexOf("IPADOS_MATERIAL_TOKENS")
    const macosBlock = src.slice(macosStart, macosEnd)
    for (const tier of ["ultrathin", "thin", "medium", "thick", "ultrathick"]) {
      expect(macosBlock).toContain(`${tier}:`)
    }
    expect(macosBlock).not.toContain("chrome:")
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

  it(":root fallback has macOS medium blur (30px) and light fill baseline", () => {
    const css = readFileSync(GEN_CSS, "utf8")
    // macOS medium is the SSR baseline per ADR-0006
    expect(css).toContain("--lq-glass-material-blur: 30px")
    // macOS medium light fill: rgba(246, 246, 246, 0.60)
    expect(css).toContain("--lq-glass-fill-0: light-dark(")
  })

  it("scopes material tokens to the surface under a platform root (ADR-0007)", () => {
    // Material is a *per-surface* property: `data-glass-material` lands on the
    // glass element (button), while `data-platform` lives on the document root
    // (ADR-0007 surface contract). The selector must therefore be a descendant
    // combinator — `:root[data-platform] [data-glass-material]` — not both
    // attributes on one element. The adjacent form `[…][…]` only matches when
    // the root itself carries the material, which no surface does, so iOS blur
    // silently fell back to the 30px macOS `:root` value (audit dim 5).
    const css = readFileSync(GEN_CSS, "utf8")
    const iosTiers = ["ultrathin", "thin", "regular", "thick", "chrome"]
    const macosTiers = ["ultrathin", "thin", "medium", "thick", "ultrathick"]
    for (const tier of iosTiers) {
      expect(css).toContain(`[data-platform="ios"] [data-glass-material="${tier}"]`)
    }
    for (const tier of macosTiers) {
      expect(css).toContain(`[data-platform="macos"] [data-glass-material="${tier}"]`)
    }
    // The buggy adjacent form must be gone entirely.
    expect(css).not.toContain(`[data-platform="ios"][data-glass-material=`)
  })

  it("emits ipados material blocks mirroring iOS HIG (ADR-0007)", () => {
    // iPadOS shares iOS's Liquid Glass material HIG, so its raw token file is a
    // copy of iOS's and the codegen must emit a parallel `[data-platform="ipados"]`
    // block for every iOS tier. Without these, an iPad surface matches neither
    // the iOS nor the macOS rule and silently falls back to the macOS `:root`
    // 30px blur — the same dim-5 failure mode, for iPad. Guards against a
    // regression that drops ipados from the codegen platform list.
    const css = readFileSync(GEN_CSS, "utf8")
    const iosTiers = ["ultrathin", "thin", "regular", "thick", "chrome"]
    for (const tier of iosTiers) {
      expect(css).toContain(`[data-platform="ipados"] [data-glass-material="${tier}"]`)
    }
    // The shared-HIG contract in numbers: iPad's `regular` resolves the iOS
    // 100px blur, never the macOS 30px fallback.
    expect(css).toMatch(
      /:root\[data-platform="ipados"\] \[data-glass-material="regular"\] \{\s*--lq-glass-material-blur: 100px;/,
    )
  })

  it("uses light-dark() for scheme-adaptive fills", () => {
    const css = readFileSync(GEN_CSS, "utf8")
    expect(css).toContain("light-dark(")
  })

  it("has vibrant fill and label vars scoped to ios and ipados", () => {
    const css = readFileSync(GEN_CSS, "utf8")
    expect(css).toContain("--lq-vibrant-fill-primary:")
    expect(css).toContain("--lq-vibrant-label-primary:")
    expect(css).toContain(`[data-platform="ios"]`)
    expect(css).toContain(`[data-platform="ipados"]`)
  })

  it("playground CSS is byte-identical to glass CSS", () => {
    const PG_CSS = resolve(REPO_ROOT, "apps/playground/src/lab/generated/material-tokens.generated.css")
    const glassCss = readFileSync(GEN_CSS, "utf8")
    const playgroundCss = readFileSync(PG_CSS, "utf8")
    expect(playgroundCss).toBe(glassCss)
  })
})
