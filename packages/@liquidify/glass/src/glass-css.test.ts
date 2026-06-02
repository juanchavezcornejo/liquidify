import { readFileSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it } from "vitest"
import { glassLayers } from "./layers"

const css = readFileSync(join(import.meta.dirname, "glass.css"), "utf8")

describe("glass.css ⇄ layer builder binding (ADR-0004)", () => {
  it("references every token a layer builder emits", () => {
    for (const layer of glassLayers) {
      for (const value of Object.values(layer.vars())) {
        if (value.startsWith("var(") || value.startsWith("url(")) {
          expect(css, `glass.css must consume "${value}" from ${layer.id}`).toContain(value)
        }
      }
    }
  })

  it("applies the lq-glass class and the filter host the engine renders", () => {
    expect(css).toMatch(/\.lq-glass\s*\{/)
    expect(css).toContain(".lq-glass-filter-host")
  })

  it("uses no raw px/em/pt or literal color (ADR-0003)", () => {
    expect(css).not.toMatch(/\b\d+(?:\.\d+)?(?:px|em|pt)\b/)
    expect(css).not.toMatch(/#[0-9a-fA-F]{3,8}|rgba?\(|hsla?\(|oklch\(/)
  })

  it("glass.css background-color references --lq-glass-fill-0 before --lq-glass-tint fallback", () => {
    const bgColorMatch = css.match(/background-color\s*:[^;]+;/)
    if (!bgColorMatch) {
      throw new Error("background-color declaration not found in glass.css")
    }
    const decl = bgColorMatch[0]
    const fill0Pos = decl.indexOf("--lq-glass-fill-0")
    const tintPos = decl.indexOf("--lq-glass-tint")
    expect(fill0Pos, "background-color should reference --lq-glass-fill-0").toBeGreaterThan(-1)
    expect(fill0Pos, "fill-0 should come before tint in the fallback chain").toBeLessThan(
      tintPos === -1 ? Number.POSITIVE_INFINITY : tintPos,
    )
  })
})
