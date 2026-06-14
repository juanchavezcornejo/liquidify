/**
 * Segmented e2e + a11y + screenshot matrix — LQ-712.
 *
 * Drives the rendered Storybook surface (chrome-free /iframe.html) in real
 * Chromium: keyboard arrow navigation (move + select), pointer tap-select, an
 * axe accessibility scan with the HIG-warn policy (ADR-0005 downgrades
 * color-contrast on the neutral pairings to a warning), and screenshot baselines
 * across the platform × viewport matrix declared in spec.md ## Platforms.
 * Baselines land under tests/__screenshots__/ (playwright.config
 * snapshotPathTemplate).
 *
 * Mutation-Probe coverage: an arrow-navigation assertion that reads aria-checked
 * before and after pressing ArrowRight — dropping the keyboard `commit` leaves
 * the selection unchanged and the test goes red.
 */
import { expect, test } from "@playwright/test"
import { runAxeWithHigPolicy } from "../../test-utils/axe"

const STORY = "/iframe.html?id=controls-segmented--default&viewMode=story"

const VIEWPORTS = [
  { name: "sm", width: 640, height: 480 },
  { name: "md", width: 768, height: 600 },
  { name: "lg", width: 1024, height: 700 },
  { name: "xl", width: 1280, height: 800 },
  { name: "2xl", width: 1536, height: 900 },
] as const

test.describe("Segmented", () => {
  test("moves and selects with the arrow keys (WAI-ARIA radiogroup pattern)", async ({ page }) => {
    await page.goto(STORY)
    const group = page.getByRole("radiogroup", { name: "3 segments" })
    const week = group.getByRole("radio", { name: "Week" })
    const month = group.getByRole("radio", { name: "Month" })
    await week.focus()
    await expect(week).toHaveAttribute("aria-checked", "true")
    await page.keyboard.press("ArrowRight")
    await expect(month).toHaveAttribute("aria-checked", "true")
    await page.keyboard.press("ArrowLeft")
    await expect(week).toHaveAttribute("aria-checked", "true")
  })

  test("Home and End jump to the bounds", async ({ page }) => {
    await page.goto(STORY)
    const group = page.getByRole("radiogroup", { name: "3 segments" })
    await group.getByRole("radio", { name: "Week" }).focus()
    await page.keyboard.press("End")
    await expect(group.getByRole("radio", { name: "Month" })).toHaveAttribute("aria-checked", "true")
    await page.keyboard.press("Home")
    await expect(group.getByRole("radio", { name: "Day" })).toHaveAttribute("aria-checked", "true")
  })

  test("a pointer tap selects the segment", async ({ page }) => {
    await page.goto(STORY)
    const group = page.getByRole("radiogroup", { name: "3 segments" })
    const month = group.getByRole("radio", { name: "Month" })
    await month.click()
    await expect(month).toHaveAttribute("aria-checked", "true")
  })

  test("axe: no blocking accessibility violations (HIG-warn policy)", async ({ page }) => {
    await page.goto(STORY)
    const blocking = await runAxeWithHigPolicy(page, "segmented")
    expect(blocking).toEqual([])
  })

  for (const vp of VIEWPORTS) {
    test(`screenshot baseline (${vp.name})`, { tag: "@visual" }, async ({ page }) => {
      // Full-viewport capture (not the element box) is the only way the matrix
      // produces 5 visually distinct baselines. Reduced motion removes the lens
      // glide timing as a snapshot variable.
      await page.emulateMedia({ reducedMotion: "reduce" })
      await page.setViewportSize({ width: vp.width, height: vp.height })
      await page.goto(STORY)
      await page.getByRole("radiogroup", { name: "3 segments" }).first().waitFor()
      await expect(page).toHaveScreenshot(`segmented-default-${vp.name}.png`, {
        maxDiffPixelRatio: 0.005,
      })
    })
  }
})
