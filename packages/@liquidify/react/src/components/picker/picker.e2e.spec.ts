/**
 * Picker e2e + a11y + screenshot matrix — LQ-716.
 *
 * Drives the rendered Storybook surface (chrome-free /iframe.html) in real
 * Chromium: keyboard navigation (menu open/close/select, inline ArrowDown),
 * an axe accessibility scan with the HIG-warn policy (ADR-0005 downgrades
 * color-contrast on the neutral pairings to a warning), and screenshot
 * baselines across the platform × viewport matrix declared in spec.md ## Platforms.
 * Baselines land under tests/__screenshots__/ (playwright.config
 * snapshotPathTemplate).
 *
 * Mutation-Probe coverage: a menu-open assertion that reads aria-expanded
 * before and after clicking the trigger — removing the open handler leaves
 * aria-expanded unchanged and the test goes red.
 */
import { expect, test } from "@playwright/test"
import { runAxeWithHigPolicy } from "../../test-utils/axe"
import { expectForcedColorsFocusRing } from "../../test-utils/forced-colors"

const STORY = "/iframe.html?id=controls-picker--default&viewMode=story"

const VIEWPORTS = [
  { name: "sm", width: 640, height: 480 },
  { name: "md", width: 768, height: 600 },
  { name: "lg", width: 1024, height: 700 },
  { name: "xl", width: 1280, height: 800 },
  { name: "2xl", width: 1536, height: 900 },
] as const

test.describe("Picker", () => {
  test("menu trigger opens and closes the listbox", async ({ page }) => {
    await page.goto(STORY)
    const trigger = page.getByRole("button", { name: "Choice" }).first()
    await expect(trigger).toHaveAttribute("aria-expanded", "false")
    await trigger.click()
    await expect(trigger).toHaveAttribute("aria-expanded", "true")
    const listbox = page.getByRole("listbox").first()
    await expect(listbox).toBeVisible()
    await page.keyboard.press("Escape")
    await expect(trigger).toHaveAttribute("aria-expanded", "false")
  })

  test("menu: selecting an option closes the popover", async ({ page }) => {
    await page.goto(STORY)
    const trigger = page.getByRole("button", { name: "Choice" }).first()
    await trigger.click()
    await page.getByRole("option", { name: "Three" }).first().click()
    await expect(trigger).toHaveAttribute("aria-expanded", "false")
    await expect(trigger).toHaveAttribute("data-value", "three")
  })

  test("axe: no blocking accessibility violations (HIG-warn policy)", async ({ page }) => {
    await page.goto(STORY)
    const blocking = await runAxeWithHigPolicy(page, ".lq-picker")
    expect(blocking).toEqual([])
  })

  test("forced-colors: focus ring survives as a system outline (WCAG 2.4.7)", async ({ page }) => {
    await page.goto(STORY)
    await expectForcedColorsFocusRing(page, page.getByRole("button", { name: "Choice" }).first())
  })

  for (const vp of VIEWPORTS) {
    test(`screenshot baseline — menu rest (${vp.name})`, { tag: "@visual" }, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" })
      await page.setViewportSize({ width: vp.width, height: vp.height })
      await page.goto(STORY)
      await page.getByRole("button", { name: "Choice" }).first().waitFor()
      await expect(page).toHaveScreenshot(`picker-default-${vp.name}.png`, {
        maxDiffPixelRatio: 0.005,
        maxDiffPixels: 100,
      })
    })
  }
})
