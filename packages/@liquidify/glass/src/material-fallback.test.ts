import { readFileSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it } from "vitest"
import { GLASS_MATERIALS } from "./layers"

/**
 * Material a11y scale + automatic fallbacks (§24.5, D6, ADR-0012).
 *
 * The scale is `frosted · regular · clear`; the authored value is demoted
 * automatically — never by the component — under the accessibility media
 * queries. The contract is asserted against the shipped CSS text because the
 * cascade *is* the implementation: jsdom applies no media queries, so the
 * stylesheet source is the deterministic surface.
 */
const glassCss = readFileSync(join(import.meta.dirname, "glass.css"), "utf8")
const materialCss = readFileSync(
  join(import.meta.dirname, "layers", "generated", "material-tokens.generated.css"),
  "utf8",
)

describe("material scale (D6, ADR-0012)", () => {
  it("is exactly frosted · regular · clear", () => {
    expect(GLASS_MATERIALS).toEqual(["frosted", "regular", "clear"])
  })

  it("generated CSS carries a block per material and none for the removed value", () => {
    for (const material of GLASS_MATERIALS) {
      expect(materialCss).toContain(`[data-glass-material="${material}"]`)
    }
    expect(materialCss).not.toContain('"interactive"')
  })

  it("frosted blurs harder than regular (the accessible tier)", () => {
    const blurOf = (material: string): number => {
      const block = materialCss.match(new RegExp(`\\[data-glass-material="${material}"\\]\\s*\\{[^}]*\\}`))?.[0]
      const blur = block?.match(/--lq-glass-material-blur:\s*([\d.]+)px/)?.[1]
      return Number(blur)
    }
    expect(blurOf("frosted")).toBeGreaterThan(blurOf("regular"))
  })
})

describe("automatic a11y fallbacks (§24.5)", () => {
  it("reduced-transparency / more-contrast demote every surface to frosted", () => {
    // The demotion block must be emitted AFTER the per-material blocks: equal
    // specificity means source order decides, so frosted wins at touch-time.
    const demotion = materialCss.match(/@media[^{]*prefers-reduced-transparency[^{]*\{[\s\S]*?\n\}/)?.[0]
    expect(demotion, "demotion media block missing").toBeTruthy()
    expect(demotion).toContain("prefers-contrast: more")
    expect(demotion).toContain("--lq-glass-material-blur")
    expect(demotion).toContain("--lq-glass-fill-0")
    const lastMaterialBlock = materialCss.lastIndexOf("[data-glass-material=")
    expect(materialCss.indexOf("prefers-reduced-transparency")).toBeGreaterThan(lastMaterialBlock)
  })

  it("reduced-transparency keeps the frost blur but drops the refraction warp", () => {
    // No url() lens under reduced transparency; the surface keeps a plain
    // blur over the opaque fill so the frosted demotion still reads as an
    // intentional material, not a dead grey box.
    const block = glassCss.match(/@media[^{]*prefers-reduced-transparency[^{]*\{[\s\S]*?\n\}/)?.[0] ?? ""
    expect(block, "glass.css reduced-transparency block missing").not.toBe("")
    expect(block).toMatch(/backdrop-filter\s*:[^;]*blur\(/)
    expect(block).not.toContain("url(")
  })

  it("forced-colors strips the material to the system palette (solid floor)", () => {
    const block = glassCss.match(/@media[^{]*forced-colors[^{]*\{[\s\S]*?\n\}/)?.[0] ?? ""
    expect(block).toContain("backdrop-filter: none")
    expect(block).toContain("Canvas")
  })

  it("no backdrop-filter support falls back to the opaque token (solid floor)", () => {
    const block = glassCss.match(/@supports not[^{]*backdrop-filter[\s\S]*?\n\}/)?.[0] ?? ""
    expect(block).toContain("--lq-color-bg-primary")
  })
})
