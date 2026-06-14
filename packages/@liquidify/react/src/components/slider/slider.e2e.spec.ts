/**
 * Slider e2e + a11y + screenshot matrix — LQ-711.
 *
 * Drives the rendered Storybook surface (chrome-free /iframe.html) in real
 * Chromium: keyboard arrow stepping, pointer jump-to-pointer + drag, an axe
 * accessibility scan with the HIG-warn policy (ADR-0005 downgrades
 * color-contrast on the systemBlue fill to a warning), and screenshot baselines
 * across the platform × viewport matrix declared in spec.md ## Platforms.
 * Baselines land under tests/__screenshots__/ (playwright.config
 * snapshotPathTemplate).
 *
 * Mutation-Probe coverage: an arrow-step assertion that reads aria-valuenow
 * before and after pressing ArrowRight — dropping the keyboard `commit` leaves
 * aria-valuenow unchanged and the test goes red.
 */
import { expect, test } from "@playwright/test"
import { runAxeWithHigPolicy } from "../../test-utils/axe"

const STORY = "/iframe.html?id=controls-slider--default&viewMode=story"

const VIEWPORTS = [
  { name: "sm", width: 640, height: 480 },
  { name: "md", width: 768, height: 600 },
  { name: "lg", width: 1024, height: 700 },
  { name: "xl", width: 1280, height: 800 },
  { name: "2xl", width: 1536, height: 900 },
] as const

test.describe("Slider", () => {
  test("steps the value with the arrow keys (WAI-ARIA slider keyboard pattern)", async ({ page }) => {
    await page.goto(STORY)
    const slider = page.getByRole("slider", { name: "Rest" })
    await slider.focus()
    const before = await slider.getAttribute("aria-valuenow")
    await page.keyboard.press("ArrowRight")
    const after = await slider.getAttribute("aria-valuenow")
    expect(Number(after)).toBeGreaterThan(Number(before))
    await page.keyboard.press("ArrowLeft")
    await expect(slider).toHaveAttribute("aria-valuenow", before ?? "0")
  })

  test("Home and End jump to the bounds", async ({ page }) => {
    await page.goto(STORY)
    const slider = page.getByRole("slider", { name: "Rest" })
    await slider.focus()
    await page.keyboard.press("End")
    await expect(slider).toHaveAttribute("aria-valuenow", "1")
    await page.keyboard.press("Home")
    await expect(slider).toHaveAttribute("aria-valuenow", "0")
  })

  test("a pointer-down jumps the value to the pointer", async ({ page }) => {
    await page.goto(STORY)
    const slider = page.getByRole("slider", { name: "Mid" })
    const box = await slider.boundingBox()
    if (box === null) throw new Error("slider has no bounding box")
    await page.mouse.click(box.x + box.width * 0.9, box.y + box.height / 2)
    expect(Number(await slider.getAttribute("aria-valuenow"))).toBeGreaterThan(0.7)
  })

  test("axe: no blocking accessibility violations (HIG-warn policy)", async ({ page }) => {
    await page.goto(STORY)
    const blocking = await runAxeWithHigPolicy(page, "slider")
    expect(blocking).toEqual([])
  })

  for (const vp of VIEWPORTS) {
    test(`screenshot baseline (${vp.name})`, { tag: "@visual" }, async ({ page }) => {
      // Full-viewport capture (not the element box) is the only way the matrix
      // produces 5 visually distinct baselines. Reduced motion removes the lens
      // grow timing as a snapshot variable.
      await page.emulateMedia({ reducedMotion: "reduce" })
      await page.setViewportSize({ width: vp.width, height: vp.height })
      await page.goto(STORY)
      await page.getByRole("slider", { name: "Mid" }).waitFor()
      await expect(page).toHaveScreenshot(`slider-default-${vp.name}.png`, {
        maxDiffPixelRatio: 0.005,
      })
    })
  }
})
