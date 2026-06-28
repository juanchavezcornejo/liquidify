/**
 * Glass engine · material-layer survival contract (visual-fidelity lifecycle
 * plan, cross-cutting A).
 *
 * Empirically (WebKit 26): Safari *retains* `url(#filter)` in the computed base
 * `backdrop-filter` rather than dropping it, and glass.css already ships the
 * `-webkit-backdrop-filter` prefix plus an `@supports` fallback. So the engine
 * is not at risk of silently collapsing — *provided the frost material layer
 * (blur + saturate) keeps rendering*, which is the one part Safari has always
 * supported and the part that makes the surface read as glass even if the SVG
 * refraction warp does not paint.
 *
 * This is that guarantee, pinned as a contract: the base `.lq-glass`
 * `backdrop-filter` must carry the platform blur + saturate on EVERY engine
 * (LQ-519 collapsed the material onto the base — the frost no longer lives on a
 * `::before`, which a backdrop root was silently neutering in Chrome). On Safari
 * the `url()` no-ops but the chained `blur()`+`saturate()` still paint; on Chrome
 * the lens paints and the same `blur()`+`saturate()` frost it — so the surface
 * reads as glass either way. This spec guards that cascade a warp's absence would
 * otherwise mask.
 */
import { expect, test } from "@playwright/test"

// The live glass-engine showcase (real GlassPrimitive cells). The earlier
// `lab-glassisolation--default` story was retired; this contract rides the
// engine story instead. (CI runs only chromium, so these @safari tests execute
// locally under --project=visual-webkit, never in CI.)
const STORY_ID = "engine--default"

const storyUrl = (): string => `/iframe.html?id=${STORY_ID}&viewMode=story`

const blurRadius = (backdrop: string): string | undefined => backdrop.match(/blur\((\d+(?:\.\d+)?)px\)/)?.[1]

test.describe("Glass engine · material-layer survival", () => {
  test("frost blur + saturate render so glass never collapses", { tag: "@safari" }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.goto(storyUrl())
    const surface = page.locator(".lq-glass").first()
    await surface.waitFor()

    // The blur+saturate are plain CSS both engines support; chained onto the base
    // backdrop-filter they are the surface's guaranteed-visible material layer.
    const frost = await surface.evaluate((el) => getComputedStyle(el).backdropFilter || el.style.backdropFilter)
    expect(frost).toContain("blur(")
    expect(frost).toContain("saturate(")

    // …and the platform cascade actually resolved to a real positive blur radius
    // (not a dropped/zeroed frost). Exact per-platform radii are pinned by the
    // component visual baselines + the token-parity gate, so keep this tolerant.
    const radius = blurRadius(frost)
    expect(radius).toBeDefined()
    expect(Number(radius)).toBeGreaterThan(0)
  })

  test("renders the per-scheme inner edge-light ::after — black light, white dark (LQ-70B glass-sim)", {
    tag: "@safari",
  }, async ({ page }) => {
    // The L1 url() warp no-ops on Safari, so the inner edge-light ::after
    // (glass-edge-light) is what keeps the surface reading as a lit glass pane.
    // Safari and Firefox now share ONE per-scheme border: black on a light page,
    // white on a dark one, a faint 0.025rem hairline at opacity 0.25. light-dark()
    // resolves from the element's used color-scheme, so drive it on the surface
    // (the story pins light) and read the resolved ::after fill — solid, no gradient.
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.goto(storyUrl())
    const surface = page.locator(".lq-glass").first()
    await surface.waitFor()

    const read = (scheme: "light" | "dark") =>
      surface.evaluate((el, s) => {
        ;(el as HTMLElement).style.colorScheme = s
        const a = getComputedStyle(el, "::after")
        return {
          content: a.content,
          bgColor: a.backgroundColor,
          bgImage: a.backgroundImage,
          mask: a.maskComposite,
          opacity: a.opacity,
        }
      }, scheme)

    const light = await read("light")
    expect(light.content).not.toBe("none")
    expect(light.bgImage, "solid keyword fill, not a gradient").toBe("none")
    expect(light.bgColor, "black border on a light page").toBe("rgb(0, 0, 0)")
    expect(light.mask).toMatch(/exclude/)
    expect(light.opacity).toBe("0.25")

    const dark = await read("dark")
    expect(dark.bgColor, "white border on a dark page").toBe("rgb(255, 255, 255)")
    expect(dark.opacity).toBe("0.25")
  })

  test("Firefox tints the inner border per scheme — black light, white dark (LQ-70B glass-sim)", {
    tag: "@firefox",
  }, async ({ page }) => {
    // Firefox lands on the same shared default edge-light block as Safari (it lacks
    // Houdini paint(), so it never hits the Chrome override). The ::after paint is a
    // per-scheme tint: black on a light page, white on a dark one, at opacity 0.25.
    // light-dark() resolves from the element's used color-scheme, so drive the
    // scheme on the surface directly (the story pins light) and read the resolved
    // ::after fill — a solid keyword colour, no gradient. Mirrors the @safari test.
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.goto(storyUrl())
    const surface = page.locator(".lq-glass").first()
    await surface.waitFor()

    const read = (scheme: "light" | "dark") =>
      surface.evaluate((el, s) => {
        ;(el as HTMLElement).style.colorScheme = s
        const a = getComputedStyle(el, "::after")
        return { bgColor: a.backgroundColor, bgImage: a.backgroundImage, opacity: a.opacity }
      }, scheme)

    const light = await read("light")
    expect(light.bgColor).toBe("rgb(0, 0, 0)")
    expect(light.bgImage, "solid keyword fill, not a gradient").toBe("none")
    expect(light.opacity).toBe("0.25")

    const dark = await read("dark")
    expect(dark.bgColor).toBe("rgb(255, 255, 255)")
    expect(dark.opacity).toBe("0.25")
  })
})
