import { readFileSync } from "node:fs"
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
