/**
 * PopUpButton e2e + a11y + screenshot matrix — LQ-720.
 *
 * Drives the rendered Storybook surface (chrome-free /iframe.html) in real
 * Chromium: keyboard navigation (menu open/close/select), an axe accessibility
 * scan with the HIG-warn policy (ADR-0005 downgrades color-contrast on the
 * neutral pairings to a warning), and screenshot baselines across the platform
 * × viewport matrix declared in spec.md ## Platforms. Baselines land under
 * tests/__screenshots__/ (playwright.config snapshotPathTemplate).
 *
 * Mutation-Probe coverage: a menu-open assertion that reads aria-expanded before
 * and after clicking the trigger — removing the open handler leaves aria-expanded
 * unchanged and the test goes red.
 */
import { expect, test } from "@playwright/test"
import { runAxeWithHigPolicy } from "../../test-utils/axe"

const STORY = "/iframe.html?id=controls-pop-up-button--default&viewMode=story"

const VIEWPORTS = [
  { name: "sm", width: 640, height: 480 },
  { name: "md", width: 768, height: 600 },
  { name: "lg", width: 1024, height: 700 },
  { name: "xl", width: 1280, height: 800 },
  { name: "2xl", width: 1536, height: 900 },
] as const

test.describe("PopUpButton", () => {
  test("selection trigger opens and closes the listbox", async ({ page }) => {
    await page.goto(STORY)
    const trigger = page.getByRole("button", { name: "Size" }).first()
    await expect(trigger).toHaveAttribute("aria-expanded", "false")
    await trigger.click()
    await expect(trigger).toHaveAttribute("aria-expanded", "true")
    const listbox = page.getByRole("listbox").first()
    await expect(listbox).toBeVisible()
    await page.keyboard.press("Escape")
    await expect(trigger).toHaveAttribute("aria-expanded", "false")
  })

  test("selection: selecting an option closes the popover", async ({ page }) => {
    await page.goto(STORY)
    const trigger = page.getByRole("button", { name: "Size" }).first()
    await trigger.click()
    await page.getByRole("option", { name: "Large" }).first().click()
    await expect(trigger).toHaveAttribute("aria-expanded", "false")
    await expect(trigger).toHaveAttribute("data-value", "large")
  })

  test("axe: no blocking accessibility violations (HIG-warn policy)", async ({ page }) => {
    await page.goto(STORY)
    const blocking = await runAxeWithHigPolicy(page, "pop-up-button")
    expect(blocking).toEqual([])
  })

  for (const vp of VIEWPORTS) {
    test(`screenshot baseline — selection rest (${vp.name})`, { tag: "@visual" }, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" })
      await page.setViewportSize({ width: vp.width, height: vp.height })
      await page.goto(STORY)
      // Wait for the component to settle
      await page.waitForSelector(".lq-pop-up-button")
      await expect(page).toHaveScreenshot(`pop-up-button-rest-${vp.name}.png`, {
        maxDiffPixelRatio: 0.005,
      })
    })
  }
})
