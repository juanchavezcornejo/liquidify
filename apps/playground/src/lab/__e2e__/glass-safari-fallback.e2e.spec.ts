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

const STORY_ID = "lab-glassisolation--default"
const IOS_BLUR = "3"

const storyUrl = (): string => {
  const params = "m=regular&p=high&iso=composite"
  const globals = "labPlatform:ios;labBackground:checker;labMotion:static;labLayout:solo"
  return `/iframe.html?id=${STORY_ID}&viewMode=story&${params}&globals=${encodeURIComponent(globals)}`
}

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

    // …and that the iOS platform cascade actually resolved (not a macOS :root
    // fallback) — the blur radius equals the iOS material token, so a
    // platform-cascade regression is caught here too.
    expect(blurRadius(frost)).toBe(IOS_BLUR)
  })
})
