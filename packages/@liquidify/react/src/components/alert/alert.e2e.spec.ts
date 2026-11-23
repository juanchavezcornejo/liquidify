/**
 * Alert e2e + a11y + screenshot matrix — LQ-730.
 *
 * Drives the rendered Storybook surface (chrome-free /iframe.html) in real
 * Chromium: a trigger presents the modal dialog, Escape and an action button
 * dismiss it, an axe accessibility scan runs the HIG-warn policy (ADR-0005),
 * and screenshot baselines capture the open two-button dialog across the
 * platform × viewport matrix declared in spec.md ## Platforms.
 *
 * Mutation-Probe coverage: an assertion that the dialog is gone after pressing
 * an action — dropping Alert's `setOpen(false)` after `onClick` leaves the
 * dialog mounted and the test goes red.
 *
 * Cross-browser matrix (audit §6.9 / §9): the core interactive contracts
 * (present, dismiss, action-press dismiss, axe) additionally carry
 * `@safari`/`@firefox` tags so `--project=visual-webkit` and
 * `--project=visual-firefox` (playwright.config.ts) exercise the same
 * behavior in WebKit and Gecko — engine-specific glass rendering is a
 * separate concern from the semantic dialog contract. Two representative
 * per-engine visual states are added below (not the full 5-viewport
 * matrix); Chromium's existing baselines are untouched.
 */
import { expect, test } from "@playwright/test"
import { runAxeWithHigPolicy } from "../../test-utils/axe"
import { expectForcedColorsFocusRing } from "../../test-utils/forced-colors"

const STORY = "/iframe.html?id=presentational-alert--default&viewMode=story"

const VIEWPORTS = [
  { name: "sm", width: 640, height: 480 },
  { name: "md", width: 768, height: 600 },
  { name: "lg", width: 1024, height: 700 },
  { name: "xl", width: 1280, height: 800 },
  { name: "2xl", width: 1536, height: 900 },
] as const

test.describe("Alert", () => {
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

  test("dismissible=false: Escape does not dismiss the blocking dialog", async ({ page }) => {
    await page.goto(STORY)
    await page.getByRole("button", { name: "Blocking (no dismiss)" }).click()
    await expect(page.getByRole("dialog")).toBeVisible()
    await page.keyboard.press("Escape")
    // No dismiss path but the action — Escape is inert.
    await expect(page.getByRole("dialog")).toBeVisible()
    // The enabled action is the guaranteed dismiss path.
    await page.getByRole("button", { name: "Done" }).click()
    await expect(page.getByRole("dialog")).toHaveCount(0)
  })

  test("dismissible=false: a scrim tap does not dismiss the blocking dialog", async ({ page }) => {
    await page.goto(STORY)
    await page.getByRole("button", { name: "Blocking (no dismiss)" }).click()
    await expect(page.getByRole("dialog")).toBeVisible()
    // Tap the top-left scrim corner, safely outside the centered card.
    await page.mouse.click(8, 8)
    await expect(page.getByRole("dialog")).toBeVisible()
  })

  test("axe: no blocking accessibility violations (HIG-warn policy)", { tag: ["@safari", "@firefox"] }, async ({
    page,
  }) => {
    await page.goto(STORY)
    await page.getByRole("button", { name: "Destructive + Cancel" }).click()
    await expect(page.getByRole("dialog")).toBeVisible()
    const blocking = await runAxeWithHigPolicy(page, ".lq-alert")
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
      await expect(page).toHaveScreenshot(`alert-default-${vp.name}.png`, {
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
    await page.keyboard.press("Tab") // keyboard modality → :focus-visible ring shows
    await expect(page).toHaveScreenshot("alert-focused-md.png", { maxDiffPixelRatio: 0.005, maxDiffPixels: 100 })
  })

  test("screenshot baseline (action-disabled)", { tag: "@visual" }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.setViewportSize({ width: 768, height: 600 })
    await page.goto(STORY)
    await page.getByRole("button", { name: "Disabled action" }).click()
    await expect(page.getByRole("dialog")).toBeVisible()
    await expect(page).toHaveScreenshot("alert-disabled-md.png", { maxDiffPixelRatio: 0.005, maxDiffPixels: 100 })
  })

  // Representative per-engine visual states (audit §6.9): one default-state
  // capture each in WebKit and Firefox, NOT the full 5-viewport matrix — the
  // per-project `snapshotPathTemplate` segment already isolates these from the
  // Chromium `visual` baselines, so neither collides nor overwrites the other.
  test("screenshot baseline (webkit default)", { tag: ["@visual", "@safari"] }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.setViewportSize({ width: 768, height: 600 })
    await page.goto(STORY)
    await page.getByRole("button", { name: "Destructive + Cancel" }).click()
    await expect(page.getByRole("dialog")).toBeVisible()
    await expect(page).toHaveScreenshot("alert-default-md.png", { maxDiffPixelRatio: 0.01, maxDiffPixels: 200 })
  })

  test("screenshot baseline (firefox default)", { tag: ["@visual", "@firefox"] }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.setViewportSize({ width: 768, height: 600 })
    await page.goto(STORY)
    await page.getByRole("button", { name: "Destructive + Cancel" }).click()
    await expect(page.getByRole("dialog")).toBeVisible()
    await expect(page).toHaveScreenshot("alert-default-md.png", { maxDiffPixelRatio: 0.01, maxDiffPixels: 200 })
  })
})
