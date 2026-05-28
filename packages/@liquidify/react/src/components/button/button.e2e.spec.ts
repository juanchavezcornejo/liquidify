/**
 * Button e2e + a11y + screenshot matrix — LQ-419.
 *
 * Drives the rendered Storybook surface (chrome-free /iframe.html) in real
 * Chromium: pointer + keyboard activation, an axe accessibility scan, the
 * Web Animations API hover assertion, and screenshot baselines across the
 * platform x viewport matrix declared in spec.md ## Platforms. Baselines land
 * under tests/__screenshots__/ (playwright.config snapshotPathTemplate) and
 * feed the step-09 review (LQ-420).
 *
 * No live Figma reference exists (see tmp/refs/button.md); the current render
 * is the accepted baseline per the LQ-419 decision.
 */
import { expect, test } from "@playwright/test"
import { runAxeWithHigPolicy } from "../../test-utils/axe"

const STORY = "/iframe.html?id=components-button--default&viewMode=story"

const VIEWPORTS = [
  { name: "sm", width: 640, height: 480 },
  { name: "md", width: 768, height: 600 },
  { name: "lg", width: 1024, height: 700 },
  { name: "xl", width: 1280, height: 800 },
  { name: "2xl", width: 1536, height: 900 },
] as const

test.describe("Button", () => {
  test("activates on pointer click, Space, and Enter", async ({ page }) => {
    await page.goto(STORY)
    const button = page.getByRole("button", { name: "Continue" })
    await button.evaluate((el) => {
      ;(el as HTMLElement & { _clicks: number })._clicks = 0
      el.addEventListener("click", () => {
        ;(el as HTMLElement & { _clicks: number })._clicks += 1
      })
    })

    await button.click()
    await button.focus()
    await page.keyboard.press("Space")
    await page.keyboard.press("Enter")

    const clicks = await button.evaluate((el) => (el as HTMLElement & { _clicks: number })._clicks)
    expect(clicks).toBe(3)
  })

  test("hover schedules a Web Animations API animation", async ({ page }) => {
    await page.goto(STORY)
    const button = page.getByRole("button", { name: "Continue" })
    await button.hover()
    const count = await button.evaluate((el) => el.getAnimations().length)
    expect(count).toBeGreaterThan(0)
  })

  test("axe: no blocking accessibility violations (HIG-warn policy)", async ({ page }) => {
    await page.goto(STORY)
    // Per ADR-0005, color-contrast violations on HIG-tokenised surfaces
    // warn but do not block; every other a11y rule still blocks.
    const blocking = await runAxeWithHigPolicy(page, "button")
    expect(blocking).toEqual([])
  })

  for (const vp of VIEWPORTS) {
    test(`screenshot baseline (${vp.name})`, async ({ page }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height })
      await page.goto(STORY)
      const button = page.getByRole("button", { name: "Continue" })
      await expect(button).toHaveScreenshot(`button-default-${vp.name}.png`, {
        maxDiffPixelRatio: 0.005,
      })
    })
  }
})
