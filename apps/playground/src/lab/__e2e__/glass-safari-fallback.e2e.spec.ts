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

  test("gains the continuous inner edge-light ::after (LQ-70B glass-sim)", { tag: "@safari" }, async ({ page }) => {
    // The L1 url() warp no-ops on Safari, so the inner edge-light ::after
    // (glass-edge-light) is what keeps the surface reading as a lit glass pane
    // rather than a flat frosted rectangle. Assert it renders with the continuous
    // edge-light gradient, carved to a hairline ring by the mask-exclude (presence,
    // not exact serialization — pixel truth lives in the visual-webkit baseline).
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.goto(storyUrl())
    const surface = page.locator(".lq-glass").first()
    await surface.waitFor()

    const after = await surface.evaluate((el) => {
      const s = getComputedStyle(el, "::after")
      return { content: s.content, bg: s.backgroundImage, mask: s.maskComposite }
    })
    expect(after.content).not.toBe("none")
    expect(after.bg).toMatch(/gradient/)
    expect(after.mask).toMatch(/exclude/)
  })
})
