import { readFileSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it } from "vitest"

const css = readFileSync(join(import.meta.dirname, "styles.css"), "utf8")

describe("global font stack (:root)", () => {
  it("applies the sans token at :root so any page loading the stylesheet gets the stack without <Theme>", () => {
    const root = css.match(/:root\s*\{[^}]*\}/)?.[0] ?? ""
    expect(root, ":root block not found in styles.css").not.toBe("")
    expect(root).toMatch(/font-family\s*:\s*var\(\s*--lq-font-family-sans\s*,/)
  })

  it("carries the literal Inter → Roboto → system fallback (dist/index.css ships the tokens @import un-inlined)", () => {
    const decl = css.match(/font-family\s*:\s*var\(\s*--lq-font-family-sans\s*,([^;]*)\)\s*;/)?.[1] ?? ""
    expect(decl, "no font-family var() with a literal fallback found").not.toBe("")
    const families = ["Inter", "Roboto", "-apple-system", "BlinkMacSystemFont", "Segoe UI", "system-ui", "sans-serif"]
    for (const family of families) {
      expect(decl).toContain(family)
    }
    // Inter leads, Roboto second — the fallback preserves the token's order.
    expect(decl.indexOf("Inter")).toBeLessThan(decl.indexOf("Roboto"))
    expect(decl.indexOf("Roboto")).toBeLessThan(decl.indexOf("-apple-system"))
  })
})
