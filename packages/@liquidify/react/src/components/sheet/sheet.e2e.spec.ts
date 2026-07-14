/**
 * Sheet e2e + a11y + screenshot matrix — LQ-721.
 *
 * Drives the rendered Storybook surface (chrome-free /iframe.html) in real
 * Chromium: a trigger presents the modal bottom sheet, Escape dismisses it, an
 * axe accessibility scan runs the HIG-warn policy (ADR-0005), and screenshot
 * baselines capture the open sheet across the platform × viewport matrix
 * declared in spec.md ## Platforms, plus the full-height and hidden-indicator
 * states.
 *
 * Mutation-Probe coverage: an assertion that the sheet is gone after Escape —
 * dropping Overlay's Escape → `onOpenChange(false)` path leaves it mounted and
 * the test goes red.
 */
import { expect, test } from "@playwright/test"
import { runAxeWithHigPolicy } from "../../test-utils/axe"

const STORY = "/iframe.html?id=presentational-sheet--default&viewMode=story"

const VIEWPORTS = [
  { name: "sm", width: 640, height: 480 },
  { name: "md", width: 768, height: 600 },
  { name: "lg", width: 1024, height: 700 },
  { name: "xl", width: 1280, height: 800 },
  { name: "2xl", width: 1536, height: 900 },
] as const

test.describe("Sheet", () => {
  test("a trigger presents the modal bottom sheet", async ({ page }) => {
    await page.goto(STORY)
    await expect(page.getByRole("dialog")).toHaveCount(0)
    await page.getByRole("button", { name: "Medium / Large detents" }).click()
    const dialog = page.getByRole("dialog")
    await expect(dialog).toBeVisible()
    await expect(dialog).toContainText("Medium / Large detents")
  })

  test("dismissed: Escape dismisses the sheet", async ({ page }) => {
    await page.goto(STORY)
    await page.getByRole("button", { name: "Medium / Large detents" }).click()
    await expect(page.getByRole("dialog")).toBeVisible()
    await page.keyboard.press("Escape")
    await expect(page.getByRole("dialog")).toHaveCount(0)
  })

  test("the drag indicator is hidden for the hidden-indicator variant", async ({ page }) => {
    await page.goto(STORY)
    await page.getByRole("button", { name: "Detents, hidden indicator" }).click()
    await expect(page.getByRole("dialog")).toBeVisible()
    await expect(page.locator(".lq-sheet-grabber")).toHaveCount(0)
  })

  test("dragging the handle down past the smallest detent dismisses it", async ({ page }) => {
    await page.setViewportSize({ width: 768, height: 900 })
    await page.goto(STORY)
    await page.getByRole("button", { name: "Medium / Large detents" }).click()
    await expect(page.getByRole("dialog")).toBeVisible()
    // The resize gesture is owned by the dedicated `.lq-sheet-handle` pan region,
    // not the card body — so the drag must originate on the handle strip.
    const handle = page.locator(".lq-sheet-handle")
    await expect(handle).toBeVisible()
    const box = await handle.boundingBox()
    if (box === null) throw new Error("no handle box")
    // Grab the handle and drag down nearly the full viewport → below the smallest
    // detent, which dismisses the sheet.
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
    await page.mouse.down()
    await page.mouse.move(box.x + box.width / 2, 880, { steps: 10 })
    await page.mouse.up()
    await expect(page.getByRole("dialog")).toHaveCount(0)
  })

  test("axe: no blocking accessibility violations (HIG-warn policy)", async ({ page }) => {
    await page.goto(STORY)
    await page.getByRole("button", { name: "Medium / Large detents" }).click()
    await expect(page.getByRole("dialog")).toBeVisible()
    const blocking = await runAxeWithHigPolicy(page, ".lq-sheet")
    expect(blocking).toEqual([])
  })

  for (const vp of VIEWPORTS) {
    test(`screenshot baseline (${vp.name})`, { tag: "@visual" }, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" })
      await page.setViewportSize({ width: vp.width, height: vp.height })
      await page.goto(STORY)
      await page.getByRole("button", { name: "Medium / Large detents" }).click()
      await expect(page.getByRole("dialog")).toBeVisible()
      await expect(page).toHaveScreenshot(`sheet-default-${vp.name}.png`, {
        maxDiffPixelRatio: 0.005,
        maxDiffPixels: 100,
      })
    })
  }

  // Per-state baselines (L17 / state_baselines): the full-height sheet and the
  // hidden-indicator sheet, so a styling regression in those states is caught.
  test("screenshot baseline (full)", { tag: "@visual" }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.setViewportSize({ width: 768, height: 600 })
    await page.goto(STORY)
    await page.getByRole("button", { name: "Plain full sheet" }).click()
    await expect(page.getByRole("dialog")).toBeVisible()
    await expect(page).toHaveScreenshot("sheet-full-md.png", { maxDiffPixelRatio: 0.005, maxDiffPixels: 100 })
  })

  test("screenshot baseline (hidden indicator)", { tag: "@visual" }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.setViewportSize({ width: 768, height: 600 })
    await page.goto(STORY)
    await page.getByRole("button", { name: "Detents, hidden indicator" }).click()
    await expect(page.getByRole("dialog")).toBeVisible()
    await expect(page).toHaveScreenshot("sheet-hidden-indicator-md.png", {
      maxDiffPixelRatio: 0.005,
      maxDiffPixels: 100,
    })
  })
})
