/**
 * Dialog e2e + a11y + screenshot matrix — LQ-748.
 *
 * Drives the rendered Storybook surface (chrome-free /iframe.html) in real
 * Chromium: a trigger presents the modal dialog, Escape and an action button
 * dismiss it, an axe accessibility scan runs the HIG-warn policy (ADR-0005),
 * and screenshot baselines capture the open two-button dialog (size="regular")
 * across the platform × viewport matrix declared in spec.md ## Platforms, plus
 * `focused` and `action-disabled` per-state baselines (spec ## Acceptance
 * criterion 3).
 *
 * PHASE-5 TEST-FIRST SCAFFOLD (LQ-748): every test below drives the real
 * Storybook build against the skeleton `dialog.tsx` (a single unconditional
 * glass surface, no Overlay/Modal composition) — RED until `/implement` lands.
 *
 * Mutation-Probe coverage (to reconfirm at `/implement`): an assertion that
 * the dialog is gone after pressing an action — dropping Dialog's
 * `setOpen(false)` after `onClick` leaves the dialog mounted and the test
 * goes red.
 */
import { expect, test } from "@playwright/test"
import { runAxeWithHigPolicy } from "../../test-utils/axe"
import { expectForcedColorsFocusRing } from "../../test-utils/forced-colors"

const STORY = "/iframe.html?id=presentational-dialog--default&viewMode=story"

const VIEWPORTS = [
  { name: "sm", width: 640, height: 480 },
  { name: "md", width: 768, height: 600 },
  { name: "lg", width: 1024, height: 700 },
  { name: "xl", width: 1280, height: 800 },
  { name: "2xl", width: 1536, height: 900 },
] as const

test.describe("Dialog", () => {
  test("a trigger presents the modal dialog", { tag: ["@safari", "@firefox"] }, async ({ page }) => {
    await page.goto(STORY)
    await expect(page.getByRole("dialog")).toHaveCount(0)
    await page.getByRole("button", { name: "Destructive + Cancel" }).click()
    const dialog = page.getByRole("dialog")
    await expect(dialog).toBeVisible()
    await expect(dialog).toContainText("Delete file?")
  })

  test("dismissed: Escape dismisses the dialog", { tag: ["@safari", "@firefox"] }, async ({ page }) => {
    await page.goto(STORY)
    await page.getByRole("button", { name: "Destructive + Cancel" }).click()
    await expect(page.getByRole("dialog")).toBeVisible()
    await page.keyboard.press("Escape")
    await expect(page.getByRole("dialog")).toHaveCount(0)
  })

  test("action-press: activating an action runs onClick, then the dialog closes", {
    tag: ["@safari", "@firefox"],
  }, async ({ page }) => {
    await page.goto(STORY)
    await page.getByRole("button", { name: "Destructive + Cancel" }).click()
    await page.getByRole("button", { name: "Delete" }).click()
    await expect(page.getByRole("dialog")).toHaveCount(0)
  })

  test("action layout: three actions stack in declaration order", async ({ page }) => {
    await page.goto(STORY)
    await page.getByRole("button", { name: "Three buttons" }).click()
    const footer = page.locator(".lq-dialog-actions")
    await expect(footer).toHaveAttribute("data-layout", "stack")
    await expect(footer.locator("button")).toHaveText(["Save", "Discard", "Cancel"])
  })

  test("accessory: a nested text field renders above the actions", async ({ page }) => {
    await page.goto(STORY)
    await page.getByRole("button", { name: "With text field" }).click()
    await expect(page.getByRole("dialog")).toBeVisible()
    await expect(page.locator(".lq-dialog-accessory")).toBeVisible()
    await expect(page.getByLabel("Name", { exact: true })).toBeVisible()
  })

  test("size: a small dialog stamps data-size=small on the card", async ({ page }) => {
    await page.goto(STORY)
    await page.getByRole("button", { name: "Small" }).click()
    await expect(page.locator(".lq-dialog")).toHaveAttribute("data-size", "small")
  })

  test("size: a large dialog stamps data-size=large on the card", async ({ page }) => {
    await page.goto(STORY)
    await page.getByRole("button", { name: "Large" }).click()
    await expect(page.locator(".lq-dialog")).toHaveAttribute("data-size", "large")
  })

  test("axe: no blocking accessibility violations (HIG-warn policy)", { tag: ["@safari", "@firefox"] }, async ({
    page,
  }) => {
    await page.goto(STORY)
    await page.getByRole("button", { name: "Destructive + Cancel" }).click()
    await expect(page.getByRole("dialog")).toBeVisible()
    const blocking = await runAxeWithHigPolicy(page, ".lq-dialog")
    expect(blocking).toEqual([])
  })

  test("forced-colors: an action keeps a visible focus ring (WCAG 2.4.7)", async ({ page }) => {
    await page.goto(STORY)
    await page.getByRole("button", { name: "Destructive + Cancel" }).click()
    await expect(page.getByRole("dialog")).toBeVisible()
    await expectForcedColorsFocusRing(page, page.getByRole("button", { name: "Cancel" }))
  })

  for (const vp of VIEWPORTS) {
    test(`screenshot baseline (${vp.name})`, { tag: "@visual" }, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" })
      await page.setViewportSize({ width: vp.width, height: vp.height })
      await page.goto(STORY)
      await page.getByRole("button", { name: "Destructive + Cancel" }).click()
      await expect(page.getByRole("dialog")).toBeVisible()
      await expect(page).toHaveScreenshot(`dialog-default-${vp.name}.png`, {
        maxDiffPixelRatio: 0.005,
        maxDiffPixels: 100,
      })
    })
  }

  // Per-state baselines (L17 / state_baselines): a focused action and a disabled
  // action, so a styling regression in those states is caught.
  test("screenshot baseline (focused)", { tag: "@visual" }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.setViewportSize({ width: 768, height: 600 })
    await page.goto(STORY)
    await page.getByRole("button", { name: "Destructive + Cancel" }).click()
    await expect(page.getByRole("dialog")).toBeVisible()
    await page.keyboard.press("Tab")
    await expect(page).toHaveScreenshot("dialog-focused-md.png", { maxDiffPixelRatio: 0.005, maxDiffPixels: 100 })
  })

  test("screenshot baseline (action-disabled)", { tag: "@visual" }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.setViewportSize({ width: 768, height: 600 })
    await page.goto(STORY)
    await page.getByRole("button", { name: "Disabled action" }).click()
    await expect(page.getByRole("dialog")).toBeVisible()
    await expect(page).toHaveScreenshot("dialog-disabled-md.png", { maxDiffPixelRatio: 0.005, maxDiffPixels: 100 })
  })

  // Representative per-engine visual states (audit §6.9): one default-state
  // capture each in WebKit and Firefox, NOT the full 5-viewport matrix.
  test("screenshot baseline (webkit default)", { tag: ["@visual", "@safari"] }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.setViewportSize({ width: 768, height: 600 })
    await page.goto(STORY)
    await page.getByRole("button", { name: "Destructive + Cancel" }).click()
    await expect(page.getByRole("dialog")).toBeVisible()
    await expect(page).toHaveScreenshot("dialog-default-md.png", { maxDiffPixelRatio: 0.01, maxDiffPixels: 200 })
  })

  test("screenshot baseline (firefox default)", { tag: ["@visual", "@firefox"] }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.setViewportSize({ width: 768, height: 600 })
    await page.goto(STORY)
    await page.getByRole("button", { name: "Destructive + Cancel" }).click()
    await expect(page.getByRole("dialog")).toBeVisible()
    await expect(page).toHaveScreenshot("dialog-default-md.png", { maxDiffPixelRatio: 0.01, maxDiffPixels: 200 })
  })
})
