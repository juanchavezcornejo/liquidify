/**
 * Text e2e + a11y + screenshot matrix.
 *
 * Drives the chrome-free Storybook surface (/iframe.html) in real Chromium: an
 * axe accessibility scan with the HIG-warn policy (ADR-0005 downgrades
 * color-contrast on the HIG system tints to a warning) and full-viewport
 * screenshot baselines across the platform × viewport matrix declared in
 * spec.md ## Platforms. Text is non-interactive — no pointer/keyboard/focus
 * tests — so the matrix is the regression floor.
 *
 * Mutation-Probe coverage: the screenshot baselines pin the rendered type ramp;
 * dropping a `data-variant` token mapping shifts the captured sizes and the
 * baseline diff goes red.
 */
import { expect, test } from "@playwright/test"
import { runAxeWithHigPolicy } from "../../test-utils/axe"

const STORY = "/iframe.html?id=presentational-text--default&viewMode=story"

const VIEWPORTS = [
  { name: "sm", width: 640, height: 480 },
  { name: "md", width: 768, height: 600 },
  { name: "lg", width: 1024, height: 700 },
  { name: "xl", width: 1280, height: 800 },
  { name: "2xl", width: 1536, height: 900 },
] as const

test.describe("Text", () => {
  test("axe: no blocking accessibility violations (HIG-warn policy)", async ({ page }) => {
    await page.goto(STORY)
    const blocking = await runAxeWithHigPolicy(page, ".lq-text")
    expect(blocking).toEqual([])
  })

  for (const vp of VIEWPORTS) {
    test(`screenshot baseline (${vp.name})`, { tag: "@visual" }, async ({ page }) => {
      // Full-viewport capture across the five widths is what makes the matrix
      // produce visually distinct baselines.
      await page.emulateMedia({ reducedMotion: "reduce" })
      await page.setViewportSize({ width: vp.width, height: vp.height })
      await page.goto(STORY)
      await page.locator(".lq-text").first().waitFor()
      await expect(page).toHaveScreenshot(`text-default-${vp.name}.png`, {
        maxDiffPixelRatio: 0.005,
      })
    })
  }
})
