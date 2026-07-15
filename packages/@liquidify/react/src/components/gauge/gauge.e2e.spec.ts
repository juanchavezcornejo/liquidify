/**
 * Gauge e2e + a11y + screenshot matrix.
 *
 * Drives the chrome-free Storybook surface (/iframe.html) in real Chromium:
 * the WAI-ARIA meter contract across every rendered variant row (the four
 * Styles rows + the 13-ring Tint palette sweep), an axe accessibility scan
 * with the HIG-warn policy (ADR-0005), and full-viewport screenshot
 * baselines across the platform × viewport matrix declared in spec.md
 * ## Platforms. Gauge is non-interactive — no pointer/keyboard/focus tests
 * of its own (the WAI-ARIA meter pattern is "Keyboard Interaction: Not
 * applicable") — so the accessibility roles and the visual matrix are the
 * regression floor.
 *
 * Mutation-Probe coverage: the screenshot baselines pin the rendered
 * label/track/fill/tick geometry; dropping a token mapping (e.g. the ring
 * sweep or the fraction-driven fill width) shifts the captured layout and
 * the baseline diff goes red.
 *
 * Browser matrix (audit §6.9): the ARIA-role/tabindex/axe assertions are
 * tagged `@safari`/`@firefox` so `visual-webkit`/`visual-firefox`
 * (playwright.config) run the same meter-contract checks. One representative
 * per-engine visual state is added below, `browserName` skip-guarded to its
 * own project so it never runs — and never needs a baseline — under the
 * grep-less `visual` (Chromium) project; the existing five-viewport Chromium
 * baselines above are untouched.
 */
import { expect, test } from "@playwright/test"
import { runAxeWithHigPolicy } from "../../test-utils/axe"

const STORY = "/iframe.html?id=presentational-gauge--default&viewMode=story"

const VIEWPORTS = [
  { name: "sm", width: 640, height: 480 },
  { name: "md", width: 768, height: 600 },
  { name: "lg", width: 1024, height: 700 },
  { name: "xl", width: 1280, height: 800 },
  { name: "2xl", width: 1536, height: 900 },
] as const

test.describe("Gauge", () => {
  test("role=meter with the required aria-value* triad on every variant row", { tag: ["@safari", "@firefox"] }, async ({
    page,
  }) => {
    await page.goto(STORY)
    const meters = page.getByRole("meter")
    await expect(meters.first()).toBeVisible()
    // 4 Styles rows + 13 Tint palette rings.
    expect(await meters.count()).toBeGreaterThanOrEqual(17)
    const count = await meters.count()
    for (let i = 0; i < count; i++) {
      const meter = meters.nth(i)
      await expect(meter).toHaveAttribute("aria-valuenow")
      await expect(meter).toHaveAttribute("aria-valuemin")
      await expect(meter).toHaveAttribute("aria-valuemax")
    }
  })

  test("carries no tabindex — Gauge is never in the tab order", { tag: ["@safari", "@firefox"] }, async ({ page }) => {
    await page.goto(STORY)
    await expect(page.getByRole("meter").first()).not.toHaveAttribute("tabindex")
  })

  test("axe: no blocking accessibility violations (HIG-warn policy)", { tag: ["@safari", "@firefox"] }, async ({
    page,
  }) => {
    await page.goto(STORY)
    const blocking = await runAxeWithHigPolicy(page, ".lq-gauge")
    expect(blocking).toEqual([])
  })

  for (const vp of VIEWPORTS) {
    test(`screenshot baseline (${vp.name})`, { tag: "@visual" }, async ({ page }) => {
      // Full-viewport capture across the five widths is what makes the matrix
      // produce visually distinct baselines. Reduced motion keeps the capture
      // deterministic (the value-change settle transition never fires).
      await page.emulateMedia({ reducedMotion: "reduce" })
      await page.setViewportSize({ width: vp.width, height: vp.height })
      await page.goto(STORY)
      await page.locator(".lq-gauge").first().waitFor()
      await expect(page).toHaveScreenshot(`gauge-default-${vp.name}.png`, {
        maxDiffPixelRatio: 0.005,
        maxDiffPixels: 100,
      })
    })
  }

  test("state baseline: default (WebKit)", { tag: ["@visual", "@safari"] }, async ({ page, browserName }) => {
    test.skip(browserName !== "webkit", "WebKit-only engine baseline")
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.setViewportSize({ width: 1024, height: 700 })
    await page.goto(STORY)
    await page.locator(".lq-gauge").first().waitFor()
    await expect(page).toHaveScreenshot("gauge-default-webkit.png", {
      maxDiffPixelRatio: 0.005,
      maxDiffPixels: 100,
    })
  })

  test("state baseline: default (Firefox)", { tag: ["@visual", "@firefox"] }, async ({ page, browserName }) => {
    test.skip(browserName !== "firefox", "Firefox-only engine baseline")
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.setViewportSize({ width: 1024, height: 700 })
    await page.goto(STORY)
    await page.locator(".lq-gauge").first().waitFor()
    await expect(page).toHaveScreenshot("gauge-default-firefox.png", {
      maxDiffPixelRatio: 0.005,
      maxDiffPixels: 100,
    })
  })
})
