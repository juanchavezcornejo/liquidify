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

  it("applies the continuous edge-light by default on EVERY backdrop-filter engine (LQ-70B glass-sim)", () => {
    // Robust Safari fix: gate ONLY on backdrop-filter support — no fragile
    // vendor/Houdini probe — so Safari (which only needs backdrop-filter) can
    // never be missed. The block also boosts the frost (x1.6) and nudges the fill
    // per scheme. Chrome matches too, then opts out in the paint() block below.
    expect(css, "edge-light gate is backdrop-filter-only").toMatch(
      /@supports\s*\(\(backdrop-filter:\s*blur\(0\)\)\s*or\s*\(-webkit-backdrop-filter:\s*blur\(0\)\)\)\s*\{/,
    )
    expect(css, "no fragile vendor probe gates the edge-light").not.toMatch(/-webkit-named-image/)
    // The FIRST ::after is the edge-light (its block precedes the Chrome override).
    const after = css.match(/\.lq-glass::after\s*\{[^}]*\}/)?.[0] ?? ""
    expect(after).toMatch(/background\s*:\s*var\(--lq-shadow-glass-edge-light/)
    expect(after).toMatch(/padding\s*:\s*var\(--lq-shadow-glass-specular-safari-width/)
    expect(after).toMatch(/mask-composite\s*:\s*exclude/)
    expect(css).toMatch(/box-shadow\s*:\s*var\(--lq-shadow-glass-edge-safari/)
    expect(css, "frost boost").toMatch(/blur\(calc\(var\(--lq-glass-blur[^;]*\*\s*1\.6/)
    expect(css, "per-scheme fill nudge").toMatch(
      /background-color\s*:\s*light-dark\(\s*color-mix\([^;]*black[^;]*color-mix\([^;]*white/,
    )
  })

  it("Chrome opts out via Houdini paint(): two-corner light + warp material restored (LQ-524)", () => {
    // Chrome runs the real warp, so it overrides the default above — gated by
    // Blink-only paint(), placed LATER so it wins for Chrome; Safari/FF lack
    // paint() and keep the edge-light.
    expect(css, "Chrome gate requires Blink-only paint()").toMatch(/@supports[^{]*paint\(/)
    // The edge-light default must precede the Chrome paint override.
    expect(css.indexOf("glass-edge-light")).toBeLessThan(css.indexOf("(background: paint(lq))"))
    // After the paint gate = the Chrome block: it restores the warp material (url
    // filter + normal, un-boosted blur) + base fill and paints the two-corner light.
    const chromeBlock = css.slice(css.indexOf("(background: paint(lq))"))
    expect(chromeBlock, "Chrome restores the warp url() filter").toMatch(/backdrop-filter:\s*var\(--lq-glass-filter/)
    expect(chromeBlock, "Chrome blur is NOT boosted").not.toMatch(/\*\s*1\.6/)
    expect(chromeBlock, "Chrome restores base fill").toMatch(/background-color:\s*var\(\s*--lq-glass-fill-0/)
    expect(chromeBlock).toMatch(/box-shadow\s*:\s*var\(--lq-shadow-glass-edge-chrome/)
    expect(chromeBlock).toMatch(/background\s*:\s*var\(--lq-shadow-glass-specular-corners/)
    // Three ::after rings total: the default edge-light + the Chrome corner-light
    // + the Firefox-only per-scheme tint override below.
    const afterCount = (css.match(/\.lq-glass::after\s*\{/g) ?? []).length
    expect(afterCount, "edge-light + Chrome corner-light + Firefox tint ::after").toBe(3)
  })

  it("tints the Firefox inner border per scheme — black in light, white in dark (LQ-70B glass-sim)", () => {
    // Firefox shows the default white edge-light, but a black border reads cleaner
    // on a light page and white on a dark one. `-moz-appearance` is Firefox-only
    // (Chrome/Safari lack it), so this lands on Firefox alone — Safari keeps white.
    // It sits AFTER the default edge-light block so it wins at equal specificity.
    expect(css, "Firefox gate is the -moz-appearance feature query").toMatch(
      /@supports\s*\(-moz-appearance:\s*none\)\s*\{/,
    )
    const ffBlock = css.slice(css.indexOf("@supports (-moz-appearance: none)"))
    expect(ffBlock, "Firefox swaps the ::after paint per scheme").toMatch(
      /\.lq-glass::after\s*\{[^}]*background\s*:\s*light-dark\(black,\s*white\)/,
    )
    expect(ffBlock, "Firefox border opacity is the firefox token").toMatch(
      /\.lq-glass::after\s*\{[^}]*opacity\s*:\s*var\(--lq-shadow-glass-specular-firefox-opacity/,
    )
    expect(ffBlock, "Firefox border thickness is the firefox width token").toMatch(
      /\.lq-glass::after\s*\{[^}]*padding\s*:\s*var\(--lq-shadow-glass-specular-firefox-width/,
    )
    // Must come after the default edge-light gate so it overrides it for Firefox.
    expect(
      css.indexOf("@supports ((backdrop-filter: blur(0))"),
      "Firefox override must follow the default edge-light block",
    ).toBeLessThan(css.indexOf("@supports (-moz-appearance: none)"))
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
