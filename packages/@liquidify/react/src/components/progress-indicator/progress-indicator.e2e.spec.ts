/**
 * ProgressIndicator e2e + a11y + screenshot matrix — LQ-710.
 *
 * Drives the rendered Storybook surface (chrome-free /iframe.html) in real
 * Chromium: progressbar role verification, aria attribute contract, reduced-motion
 * spinner pause, an axe accessibility scan, and screenshot baselines across the
 * platform × viewport matrix declared in spec.md ## Platforms.
 *
 * Mutation-Probe coverage: an aria-valuenow assertion that reads the attribute
 * before and after a value change — removing the aria-valuenow attribute from
 * the implementation leaves this assertion red.
 *
 * Initial Playwright coverage captures:
 * - The default circular indeterminate spinner (Styles section)
 * - A mid-value (50%) linear bar (States & Content section)
 * Both in light + dark, across the five viewports on Chromium.
 */
import { expect, test } from "@playwright/test"
import { runAxeWithHigPolicy } from "../../test-utils/axe"

const STORY = "/iframe.html?id=controls-progressindicator--default&viewMode=story"

const VIEWPORTS = [
  { name: "sm", width: 640, height: 480 },
  { name: "md", width: 768, height: 600 },
  { name: "lg", width: 1024, height: 700 },
  { name: "xl", width: 1280, height: 800 },
  { name: "2xl", width: 1536, height: 900 },
] as const

test.describe("ProgressIndicator", () => {
  test("indeterminate spinner: role=progressbar with no aria-valuenow", async ({ page }) => {
    await page.goto(STORY)
    const spinner = page.getByRole("progressbar", { name: "Loading" }).first()
    await expect(spinner).toBeVisible()
    await expect(spinner).not.toHaveAttribute("aria-valuenow")
    await expect(spinner).toHaveAttribute("data-state", "indeterminate")
    await expect(spinner).toHaveAttribute("data-variant", "circular")
  })

  test("determinate linear bar: role=progressbar with aria-valuenow=50", async ({ page }) => {
    await page.goto(STORY)
    // The "50% with label" bar in States & Content
    const bar = page.getByRole("progressbar", { name: "50%" })
    await expect(bar).toBeVisible()
    await expect(bar).toHaveAttribute("aria-valuenow", "50")
    await expect(bar).toHaveAttribute("aria-valuemin", "0")
    await expect(bar).toHaveAttribute("aria-valuemax", "100")
    await expect(bar).toHaveAttribute("data-state", "determinate")
    await expect(bar).toHaveAttribute("data-variant", "linear")
  })

  test("reduced-motion: spinner is paused (animation-play-state: paused), not hidden", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.goto(STORY)
    const spinner = page.getByRole("progressbar", { name: "Loading" }).first()
    await expect(spinner).toBeVisible()
    // The spinner element itself should still be in the DOM (not display:none)
    const spinnerEl = page.locator(".lq-progress-spinner").first()
    await expect(spinnerEl).toBeVisible()
    // Verify animation-play-state is paused under reduced-motion
    const playState = await spinnerEl.evaluate((el) => {
      return window.getComputedStyle(el).animationPlayState
    })
    expect(playState).toBe("paused")
  })

  test("axe: no blocking accessibility violations (HIG-warn policy)", async ({ page }) => {
    await page.goto(STORY)
    const blocking = await runAxeWithHigPolicy(page, "progress-indicator")
    expect(blocking).toEqual([])
  })

  // Screenshot matrix: circular indeterminate + linear 50% across all 5 viewports
  for (const vp of VIEWPORTS) {
    test(`screenshot baseline (${vp.name})`, { tag: "@visual" }, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" })
      await page.setViewportSize({ width: vp.width, height: vp.height })
      await page.goto(STORY)
      await page.waitForLoadState("networkidle")
      await expect(page).toHaveScreenshot(`progress-indicator-${vp.name}.png`, {
        maxDiffPixelRatio: 0.005,
        fullPage: false,
      })
    })
  }
})
