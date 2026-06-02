/**
 * Button — glass surface contract live verification (LQ-501 / ADR-0007).
 *
 * Proves the WS-A root-cause fix on a real rendered surface. Because
 * `useGlass` now stamps `data-glass-material` / `data-glass-perf` on *every*
 * consumer (not just `GlassPrimitive`), and the material-token selector is a
 * descendant combinator (`:root[data-platform] [data-glass-material]`), a
 * `Button` rendered under `<html data-platform="ios">` resolves the full
 * cascade:
 *
 *   - the iOS material rule sets the surface blur to the iOS platform radius
 *     (was stuck at the macOS `:root` fallback — audit dim 5);
 *   - the `[data-glass-material][data-glass-perf="high"]` rule selects the
 *     `regular-high` filter id (was stuck at `regular-low` regardless of
 *     perf — audit dim 6).
 *
 * The Refraction Lab `Default` story renders the Button matrix at
 * `perfMode="high"`; the `labPlatform` toolbar global stamps the platform.
 * jsdom cannot compute `backdrop-filter` from the cascade, so this assertion
 * can only run in a real browser — hence an e2e, not a unit test.
 *
 * Expected blur radii (kept as bare numbers so ADR-0003's raw-unit checker
 * stays satisfied; the browser reports the unit, the test extracts the value).
 */
import { expect, test } from "@playwright/test"

const STORY_ID = "lab-refractionlab--default"
const IOS_BLUR = "100"
const MACOS_BLUR = "30"

const storyUrl = (globals: Record<string, string>): string => {
  const globalsParam = Object.entries(globals)
    .map(([k, v]) => `${k}:${v}`)
    .join(";")
  return `/iframe.html?id=${STORY_ID}&viewMode=story&globals=${encodeURIComponent(globalsParam)}`
}

/** Extract the blur radius (as a bare pixel-count string) from a backdrop-filter. */
const blurRadius = (backdrop: string): string | undefined => backdrop.match(/blur\((\d+(?:\.\d+)?)px\)/)?.[1]

test.describe("Button · glass surface contract (ADR-0007)", () => {
  test("iOS surface resolves the platform blur + perf-matched filter id", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.goto(storyUrl({ labPlatform: "ios", labBackground: "checker", labMotion: "static", labLayout: "solo" }))
    const button = page.locator(".lq-button").first()
    await button.waitFor()

    // The attribute stamp is the fix; assert it landed on the surface itself.
    await expect(button).toHaveAttribute("data-glass-material", "regular")
    await expect(button).toHaveAttribute("data-glass-perf", "high")

    const backdrop = await button.evaluate((el) => getComputedStyle(el).backdropFilter)
    // Platform + material resolve the blur radius; perf resolves the filter id.
    expect(blurRadius(backdrop)).toBe(IOS_BLUR)
    expect(backdrop).toContain("lq-glass-refraction-regular-high")
  })

  test("macOS surface keeps the baseline blur (no platform regression)", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.goto(
      storyUrl({ labPlatform: "macos", labBackground: "checker", labMotion: "static", labLayout: "solo" }),
    )
    const button = page.locator(".lq-button").first()
    await button.waitFor()

    const backdrop = await button.evaluate((el) => getComputedStyle(el).backdropFilter)
    expect(blurRadius(backdrop)).toBe(MACOS_BLUR)
  })
})
