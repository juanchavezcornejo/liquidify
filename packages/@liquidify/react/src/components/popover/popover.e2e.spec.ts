/**
 * Popover e2e + a11y + screenshot matrix — LQ-726.
 *
 * Drives the rendered Storybook surface (chrome-free /iframe.html) in real
 * Chromium: a trigger presents the anchored, caret-bearing free-form bubble,
 * an outside tap / Escape / focus-loss dismiss it (non-modal, no scrim, no
 * focus trap), an axe accessibility scan runs the HIG-warn policy
 * (ADR-0005), and screenshot baselines capture the open bubble (+ caret)
 * across the platform × viewport matrix declared in spec.md ## Platforms.
 *
 * Because the demo reuses the identical "Show popover" trigger label across
 * sections, every test disambiguates by SCOPED queries (a per-section
 * container), never by label text alone (spec.md ## Anatomy).
 *
 * Mutation-Probe coverage: an assertion that the bubble carries a caret nub
 * (`.lq-popup-caret`) — dropping the `caret` prop Popover passes to
 * `Popup.Content` leaves the nub out and this test goes red.
 */
import { expect, test } from "@playwright/test"
import { runAxeWithHigPolicy } from "../../test-utils/axe"
import { expectForcedColorsFocusRing } from "../../test-utils/forced-colors"

const STORY = "/iframe.html?id=presentational-popover--default&viewMode=story"

const VIEWPORTS = [
  { name: "sm", width: 640, height: 480 },
  { name: "md", width: 768, height: 600 },
  { name: "lg", width: 1024, height: 700 },
  { name: "xl", width: 1280, height: 800 },
  { name: "2xl", width: 1536, height: 900 },
] as const

test.describe("Popover", () => {
  test("a trigger presents the anchored bubble with a caret", { tag: ["@safari", "@firefox"] }, async ({ page }) => {
    await page.goto(STORY)
    const section = page.getByText("States & Content").locator("../..")
    await expect(page.getByRole("dialog")).toHaveCount(0)
    await section.getByRole("button", { name: "Show popover" }).click()
    await expect(page.getByRole("dialog")).toBeVisible()
    await expect(page.locator(".lq-popup-caret")).toBeVisible()
  })

  test("dismissed: an outside tap dismisses the bubble", { tag: ["@safari", "@firefox"] }, async ({ page }) => {
    await page.goto(STORY)
    const section = page.getByText("States & Content").locator("../..")
    await section.getByRole("button", { name: "Show popover" }).click()
    await expect(page.getByRole("dialog")).toBeVisible()
    await page.mouse.click(5, 5)
    await expect(page.getByRole("dialog")).toHaveCount(0)
  })

  test("dismissed: Escape closes the bubble and restores focus to the trigger", async ({ page }) => {
    await page.goto(STORY)
    const section = page.getByText("States & Content").locator("../..")
    const showPopover = section.getByRole("button", { name: "Show popover" })
    await showPopover.click()
    await expect(page.getByRole("dialog")).toBeVisible()
    await page.keyboard.press("Escape")
    await expect(page.getByRole("dialog")).toHaveCount(0)
    await expect(showPopover).toBeFocused()
  })

  test("dismissed: focus leaving the panel (Tab-out) closes it and restores focus to the trigger", async ({ page }) => {
    await page.goto(STORY)
    const section = page.getByText("Placement").locator("../..")
    const bottom = section.getByRole("button", { name: "Bottom" })
    await bottom.click()
    await expect(page.getByRole("dialog")).toBeVisible()
    await page.keyboard.press("Tab")
    await expect(page.getByRole("dialog")).toHaveCount(0)
    await expect(bottom).toBeFocused()
  })

  test("axe: no blocking accessibility violations (HIG-warn policy)", { tag: ["@safari", "@firefox"] }, async ({
    page,
  }) => {
    await page.goto(STORY)
    const section = page.getByText("States & Content").locator("../..")
    await section.getByRole("button", { name: "Show popover" }).click()
    await expect(page.getByRole("dialog")).toBeVisible()
    const blocking = await runAxeWithHigPolicy(page, ".lq-popover")
    expect(blocking).toEqual([])
  })

  test("forced-colors: the trigger keeps a visible focus ring (WCAG 2.4.7)", async ({ page }) => {
    await page.goto(STORY)
    const section = page.getByText("States & Content").locator("../..")
    await expectForcedColorsFocusRing(page, section.getByRole("button", { name: "Show popover" }))
  })

  for (const vp of VIEWPORTS) {
    test(`screenshot baseline (${vp.name})`, { tag: "@visual" }, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" })
      await page.setViewportSize({ width: vp.width, height: vp.height })
      await page.goto(STORY)
      const section = page.getByText("States & Content").locator("../..")
      await section.getByRole("button", { name: "Show popover" }).click()
      await expect(page.getByRole("dialog")).toBeVisible()
      await expect(page).toHaveScreenshot(`popover-default-${vp.name}.png`, {
        maxDiffPixelRatio: 0.005,
        maxDiffPixels: 100,
      })
    })
  }

  // Representative per-engine visual states (audit §6.9): one default-state
  // capture each in WebKit and Firefox, NOT the full 5-viewport matrix.
  test("screenshot baseline (webkit default)", { tag: ["@visual", "@safari"] }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.setViewportSize({ width: 768, height: 600 })
    await page.goto(STORY)
    const section = page.getByText("States & Content").locator("../..")
    await section.getByRole("button", { name: "Show popover" }).click()
    await expect(page.getByRole("dialog")).toBeVisible()
    await expect(page).toHaveScreenshot("popover-default-md.png", {
      maxDiffPixelRatio: 0.01,
      maxDiffPixels: 200,
    })
  })

  test("screenshot baseline (firefox default)", { tag: ["@visual", "@firefox"] }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.setViewportSize({ width: 768, height: 600 })
    await page.goto(STORY)
    const section = page.getByText("States & Content").locator("../..")
    await section.getByRole("button", { name: "Show popover" }).click()
    await expect(page.getByRole("dialog")).toBeVisible()
    await expect(page).toHaveScreenshot("popover-default-md.png", {
      maxDiffPixelRatio: 0.01,
      maxDiffPixels: 200,
    })
  })

  test("screenshot baseline (focused)", { tag: "@visual" }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.setViewportSize({ width: 768, height: 600 })
    await page.goto(STORY)
    const section = page.getByText("States & Content").locator("../..")
    await section.getByRole("button", { name: "Show popover" }).focus()
    await expect(page).toHaveScreenshot("popover-focused-md.png", { maxDiffPixelRatio: 0.005, maxDiffPixels: 100 })
  })

  test("screenshot baseline (disabled)", { tag: "@visual" }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.setViewportSize({ width: 768, height: 600 })
    await page.goto(STORY)
    const section = page.getByText("Disabled").locator("../..")
    const trigger = section.getByRole("button", { name: "Show popover" })
    await expect(trigger).toBeDisabled()
    await trigger.scrollIntoViewIfNeeded()
    await expect(page).toHaveScreenshot("popover-disabled-md.png", { maxDiffPixelRatio: 0.005, maxDiffPixels: 100 })
  })
})
