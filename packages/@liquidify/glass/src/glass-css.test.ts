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

  it("base .lq-glass backdrop-filter chains refraction url() + blur + saturate (LQ-519)", () => {
    // The material is ONE backdrop-filter on the base so it samples the page
    // directly: a backdrop-filter on the base is a backdrop root, so a child
    // ::before blur would sample only the uniform base fill and be neutered in
    // Chrome (the LQ-519 bug). Displace first, then blur the bent backdrop.
    const base = css.match(/\.lq-glass\s*\{[^}]*\}/)?.[0] ?? ""
    expect(base, "base .lq-glass block not found").not.toBe("")
    expect(base).toMatch(/backdrop-filter\s*:[^;]*var\(--lq-glass-filter/)
    expect(base).toMatch(/backdrop-filter\s*:[^;]*blur\(/)
    expect(base).toMatch(/backdrop-filter\s*:[^;]*saturate\(/)
    // url() must precede blur() in the chain (displace, then frost).
    const decl = base.match(/[^-]backdrop-filter\s*:([^;]*);/)?.[1] ?? ""
    expect(decl.indexOf("url(")).toBeGreaterThanOrEqual(0)
    expect(decl.indexOf("url(")).toBeLessThan(decl.indexOf("blur("))
  })

  it("has no ::before frost layer — the material lives on the base (LQ-519)", () => {
    // The frost pseudo was removed: with blur on the base there is no nested
    // backdrop root, and Safari (url() no-op) still frosts via the base
    // blur+saturate without a second layer (no double-blur).
    expect(css).not.toMatch(/\.lq-glass::before\s*\{/)
  })

  it("lifts surface content above the material via .lq-glass > * z-index:1", () => {
    // Content is a child painted above the base material, kept above the
    // box-shadow rim; element children only.
    expect(css).toMatch(/\.lq-glass\s*>\s*\*\s*\{[^}]*z-index\s*:\s*1\b/)
  })

  it("keeps the box-shadow --lq-glass-specular as the base rim (per-engine overrides below) (LQ-524)", () => {
    // The base .lq-glass box-shadow carries --lq-glass-specular; Chrome and
    // Safari/FF each re-declare box-shadow in their @supports block (the inline
    // custom prop can't be overridden), so this base rim is the cascade origin.
    expect(css).toMatch(/box-shadow\s*:[^;]*--lq-glass-specular/)
  })

  it("renders the two-corner inner-border ::after in Chrome, gated by Houdini paint() (LQ-524)", () => {
    // Chrome gets the diagonal corner glint (glass-specular-corners) on top of the
    // L1 warp. Gated by the same url()-in-backdrop-filter + Blink-only paint() so
    // Safari/FF take the continuous-edge-light path instead (next test).
    expect(css, "Chrome gate must require Blink-only paint()").toMatch(/@supports[^{]*paint\(/)
    const chromeGate = css.match(/@supports[^{]*backdrop-filter:\s*url\([^{]*paint\([^{]*\{/)
    expect(chromeGate, "Chrome @supports gate not found").not.toBeNull()
    // The FIRST ::after is the Chrome one (its block precedes the Safari block).
    const after = css.match(/\.lq-glass::after\s*\{[^}]*\}/)?.[0] ?? ""
    expect(after, ".lq-glass::after block not found").not.toBe("")
    // Token-driven only (ADR-0003 guard above stays green).
    expect(after).toMatch(/inset\s*:\s*var\(--lq-shadow-glass-specular-inset/)
    expect(after).toMatch(/padding\s*:\s*var\(--lq-shadow-glass-specular-width/)
    expect(after).toMatch(/background\s*:\s*var\(--lq-shadow-glass-specular-corners/)
    expect(after).toMatch(/mask[^;]*var\(--lq-shadow-glass-specular-mask/)
    expect(after).toMatch(/mask-composite\s*:\s*exclude/)
  })

  it("targets Safari/FF by vendor feature (not the leaky paint() gate) and overrides Chrome (LQ-70B glass-sim)", () => {
    // Real Safari can report @supports(background: paint()) = true, so a
    // `not (paint)` gate would drop it onto the Chrome corner-light. Target
    // Safari/FF by reliable vendor features (-moz-appearance / -webkit-named-image)
    // and place the block AFTER the Chrome gate so it wins for any Safari that also
    // matched paint(). Chrome matches neither vendor feature → keeps its look.
    expect(css, "Safari detector").toMatch(/@supports[^{]*-webkit-named-image\([^{]*\{/)
    expect(css, "Firefox detector in the same gate").toMatch(/@supports[^{]*-moz-appearance[^{]*-webkit-named-image/)
    // Override order: the Safari/FF block sits after the Chrome (paint) gate.
    expect(css.indexOf("-webkit-named-image")).toBeGreaterThan(css.indexOf("(background: paint(lq))"))
    // The Safari path: drop the doubled specular, paint the continuous edge-light,
    // and boost the frost (no warp depth) by re-declaring backdrop-filter.
    expect(css).toMatch(/box-shadow\s*:\s*var\(--lq-shadow-glass-edge-safari/)
    expect(css).toMatch(/background\s*:\s*var\(--lq-shadow-glass-edge-light/)
    expect(css, "Safari/FF frost boost").toMatch(/blur\(calc\(var\(--lq-glass-blur[^;]*\*\s*1\.6/)
    // Theme-aware fill: light-dark picks the whole per-scheme expression so the
    // shifts differ — a small mix toward black in light, a larger mix toward white
    // in dark.
    expect(css, "Safari/FF theme-aware fill shift").toMatch(
      /background-color\s*:\s*light-dark\(\s*color-mix\([^;]*black[^;]*color-mix\([^;]*white/,
    )
    // Two ::after rings: the Chrome corner-light and the Safari edge-light.
    const afterCount = (css.match(/\.lq-glass::after\s*\{/g) ?? []).length
    expect(afterCount, "expected a Chrome ::after AND a Safari ::after").toBe(2)
  })

  it("derives the corner light colour from the surface fill so it inherits the tint (LQ-524)", () => {
    // Reusable: the light colour is a lightened (whiter) mix of whatever fills the
    // surface (--lq-glass-fill-0), so a blue tint glints pale blue, a red tint pale
    // red, etc. — one formula, no per-colour rule. `white` is a keyword and
    // color-mix is not a literal colour, so glass.css stays ADR-0003-clean.
    expect(css).toMatch(/--lq-glass-specular-tint\s*:\s*color-mix\([^;]*var\(--lq-glass-fill-0/)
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

  it("app-forced high contrast is colour-only — remaps tokens, no engine change (LQ-534)", () => {
    // <IncreaseContrast level="on"> stamps data-glass-contrast="on"; the cascade
    // remaps the colour tokens to their -ic siblings and touches NOTHING on the
    // engine (no backdrop-filter/filter/blur/url/box-shadow). The material, blur
    // and refraction warp are identical to the default path (ADR-0019).
    const block = css.match(/\[data-glass-contrast="on"\]\s*\{[\s\S]*?\n\}/)?.[0] ?? ""
    expect(block, "forced-contrast block not found").not.toBe("")
    expect(block).toContain("--lq-color-accent: var(--lq-color-accent-ic)")
    for (const decl of ["backdrop-filter", "filter:", "box-shadow", "transform", "url(", "blur("]) {
      expect(block, `forced-contrast block must not set ${decl}`).not.toContain(decl)
    }
    // glass-tint is never remapped, so the glass material is provably untouched.
    expect(block).not.toContain("--lq-color-glass-tint")
  })

  it("strengthens every system tint colour to its -ic sibling under contrast (T1)", () => {
    // The [data-tint] map reads --lq-color-system-<hue>-default-*, so remapping
    // default→ic for the whole palette deepens ANY control's tint under contrast,
    // not only Button's blue.
    const block = css.match(/\[data-glass-contrast="on"\]\s*\{[\s\S]*?\n\}/)?.[0] ?? ""
    const HUES = [
      "blue",
      "brown",
      "cyan",
      "green",
      "indigo",
      "mint",
      "orange",
      "pink",
      "purple",
      "red",
      "teal",
      "yellow",
    ]
    for (const hue of HUES) {
      expect(block, `${hue} not strengthened (light)`).toContain(
        `--lq-color-system-${hue}-default-light: var(--lq-color-system-${hue}-ic-light)`,
      )
      expect(block, `${hue} not strengthened (dark)`).toContain(
        `--lq-color-system-${hue}-default-dark: var(--lq-color-system-${hue}-ic-dark)`,
      )
    }
  })

  it("sets the default text colour to the theme-aware label token (LQ-533)", () => {
    // Default surface text flips black->white with the active scheme via
    // light-dark() over the label token pair, resolved by <Theme>'s
    // color-scheme. Token-only, so the ADR-0003 no-literal-colour guard holds.
    expect(css).toContain("color: light-dark(var(--lq-color-label-primary-light), var(--lq-color-label-primary-dark))")
  })

  it("gives every <Theme> descendant a zero-specificity flipping default colour (LQ-534)", () => {
    // Bare text outside a .lq-glass surface (trigger buttons, captions) must
    // still flip black->white with the scheme. <Theme> stamps data-lq-theme;
    // a :where() rule there sets the same label pair at specificity 0 so it
    // is inherited by all descendants yet overridden by any component prop,
    // parent style, or the .lq-glass colour. Token-only (ADR-0003 guard holds).
    const block = css.match(/:where\(\[data-lq-theme\]\)\s*\{[^}]*\}/)?.[0] ?? ""
    expect(block, ":where([data-lq-theme]) default-colour rule not found").not.toBe("")
    expect(block).toContain(
      "color: light-dark(var(--lq-color-label-primary-light), var(--lq-color-label-primary-dark))",
    )
  })

  it("gives every <Theme> descendant the library font, not just .lq-glass surfaces (LQ-534)", () => {
    // Bare text outside a .lq-glass surface (captions, lab-demo labels) must use
    // --lq-font-family-sans too, so font-family is part of the same
    // zero-specificity <Theme> default — inherited, overridable, token-driven.
    const block = css.match(/:where\(\[data-lq-theme\]\)\s*\{[^}]*\}/)?.[0] ?? ""
    expect(block).toMatch(/font-family\s*:\s*var\(--lq-font-family-sans,[^)]*sans-serif\)/)
  })

  it("does not pin color-scheme on .lq-glass so surfaces inherit <Theme> (theme wiring)", () => {
    // A color-scheme set on .lq-glass itself outranks the scheme <Theme> sets on
    // an ancestor, making light-dark() follow the OS instead of the provider.
    // Surfaces must inherit it; the default is seeded at :root instead.
    const base = css.match(/\.lq-glass\s*\{[^}]*\}/)?.[0] ?? ""
    expect(base, "base .lq-glass block not found").not.toBe("")
    expect(base).not.toMatch(/color-scheme\s*:/)
  })

  it("seeds color-scheme: light dark at :root so light-dark() resolves with no <Theme>", () => {
    expect(css).toMatch(/:root\s*\{[^}]*color-scheme\s*:\s*light dark/)
  })

  it("font-family falls back to a system stack when the token CSS is absent", () => {
    const base = css.match(/\.lq-glass\s*\{[^}]*\}/)?.[0] ?? ""
    expect(base).toMatch(/font-family\s*:\s*var\(--lq-font-family-sans,[^)]*sans-serif\)/)
  })
})
