import { readFileSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it } from "vitest"
import { GLASS_MATERIALS } from "./layers"

/**
 * Material scale + a11y policy (§24.5, D6, ADR-0012 → ADR-0021).
 *
 * The scale is `frosted · regular · clear`. Accessibility is **colour-only**
 * (ADR-0021, supersedes the ADR-0012 demotion): neither
 * `prefers-reduced-transparency` nor `prefers-contrast` may change the material
 * tier, blur, or warp — they remap colour tokens to their increased-contrast
 * (-ic) siblings and nothing else. The contract is asserted against the shipped
 * CSS text because the cascade *is* the implementation: jsdom applies no media
 * queries, so the stylesheet source is the deterministic surface.
 */
const glassCss = readFileSync(join(import.meta.dirname, "glass.css"), "utf8")
const materialCss = readFileSync(
  join(import.meta.dirname, "layers", "generated", "material-tokens.generated.css"),
  "utf8",
)

const ENGINE_DECLS = ["backdrop-filter", "filter:", "box-shadow", "transform", "url(", "blur("]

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

describe("a11y is colour-only — no engine demotion (ADR-0021)", () => {
  it("generated material CSS has no reduced-transparency / contrast demotion", () => {
    // The material tier never changes for an a11y preference any more.
    expect(materialCss).not.toContain("prefers-reduced-transparency")
    expect(materialCss).not.toContain("prefers-contrast")
  })

  it("glass.css never demotes the material — reduced-transparency has no rule", () => {
    // Reduced transparency is a transparency signal, not a colour one: it must
    // not touch the engine, so there is no @media rule for it at all. (An
    // explanatory comment may still name it — match the rule, not the string.)
    expect(glassCss).not.toMatch(/@media[^{]*prefers-reduced-transparency/)
  })

  it("the prefers-contrast block remaps colour tokens only (no engine props)", () => {
    const block = glassCss.match(/@media[^{]*prefers-contrast[\s\S]*?\n\}/)?.[0] ?? ""
    expect(block, "prefers-contrast block missing").not.toBe("")
    for (const decl of ENGINE_DECLS) {
      expect(block, `prefers-contrast block must not set ${decl}`).not.toContain(decl)
    }
    expect(block).toContain("--lq-color-accent: var(--lq-color-accent-ic)")
    expect(block).toContain("--lq-color-label-primary-light: var(--lq-color-label-primary-ic-light)")
    // system-blue is consumed by the tinted/plain Button label — it must
    // strengthen under contrast too (LQ-534).
    expect(block).toContain("--lq-color-system-blue-default-light: var(--lq-color-system-blue-ic-light)")
  })

  it("the app-forced data-glass-contrast block is colour-only and spares the glass tint", () => {
    const block = glassCss.match(/\[data-glass-contrast="on"\]\s*\{[\s\S]*?\n\}/)?.[0] ?? ""
    expect(block, "data-glass-contrast block missing").not.toBe("")
    for (const decl of ENGINE_DECLS) {
      expect(block, `forced-contrast block must not set ${decl}`).not.toContain(decl)
    }
    expect(block).toContain("--lq-color-label-primary-light: var(--lq-color-label-primary-ic-light)")
    // glass-tint* is never remapped, so the material is provably untouched.
    expect(block).not.toContain("--lq-color-glass-tint")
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
