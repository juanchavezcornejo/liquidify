/**
 * ActionSheet e2e + a11y + screenshot matrix — LQ-729.
 *
 * Drives the rendered Storybook surface (chrome-free /iframe.html) in real
 * Chromium: a trigger presents the anchored action menu, an outside tap and an
 * action dismiss it, an axe accessibility scan runs the HIG-warn policy
 * (ADR-0005), and screenshot baselines capture the open action list across the
 * platform × viewport matrix declared in spec.md ## Platforms.
 *
 * Mutation-Probe coverage: an assertion that the menu is gone after pressing an
 * action — dropping ActionSheet's `setOpen(false)` after `onClick` leaves the
 * menu mounted and the test goes red.
 *
 * Cross-browser matrix (audit §6.9 / §9): the core interactive contracts
 * (present, action-press dismiss, outside-tap dismiss, axe) additionally
 * carry `@safari`/`@firefox` tags so `--project=visual-webkit` and
 * `--project=visual-firefox` (playwright.config.ts) exercise the same
 * behavior in WebKit and Gecko. Two representative per-engine visual states
 * are added below (not the full 5-viewport matrix); Chromium's existing
 * baselines are untouched.
 */
import { expect, test } from "@playwright/test"
import { runAxeWithHigPolicy } from "../../test-utils/axe"
import { expectForcedColorsFocusRing } from "../../test-utils/forced-colors"

const STORY = "/iframe.html?id=presentational-actionsheet--default&viewMode=story"

const VIEWPORTS = [
  { name: "sm", width: 640, height: 480 },
  { name: "md", width: 768, height: 600 },
  { name: "lg", width: 1024, height: 700 },
  { name: "xl", width: 1280, height: 800 },
  { name: "2xl", width: 1536, height: 900 },
] as const

test.describe("ActionSheet", () => {
  test("a trigger presents the anchored menu", { tag: ["@safari", "@firefox"] }, async ({ page }) => {
    await page.goto(STORY)
    await expect(page.getByRole("menu")).toHaveCount(0)
    await page.getByRole("button", { name: "Show actions" }).click()
    await expect(page.getByRole("menu")).toBeVisible()
    await expect(page.getByRole("menuitem", { name: "Take Photo" })).toBeVisible()
  })

  test("action-press: activating an action runs onClick, then the menu closes (dismissed)", {
    tag: ["@safari", "@firefox"],
  }, async ({ page }) => {
    await page.goto(STORY)
    await page.getByRole("button", { name: "Show actions" }).click()
    await page.getByRole("menuitem", { name: "Take Photo" }).click()
    await expect(page.getByRole("menu")).toHaveCount(0)
  })

  test("dismissed: an outside tap dismisses the menu", { tag: ["@safari", "@firefox"] }, async ({ page }) => {
    await page.goto(STORY)
    await page.getByRole("button", { name: "Show actions" }).click()
    await expect(page.getByRole("menu")).toBeVisible()
    await page.mouse.click(5, 5)
    await expect(page.getByRole("menu")).toHaveCount(0)
  })

  test("dismissed: focus leaving the menu preserves its outside target", { tag: ["@browser-matrix"] }, async ({
    page,
  }) => {
    await page.goto(STORY)
    const showActions = page.getByRole("button", { name: "Show actions" })
    await showActions.click()
    await expect(page.getByRole("menu")).toBeVisible()
    // Focus enters the first menuitem on open; move focus out of the menu.
    await page.getByRole("menuitem", { name: "Take Photo" }).focus()
    await page.getByRole("button", { name: "With visible title & message" }).focus()
    await expect(page.getByRole("menu")).toHaveCount(0)
    await expect(page.getByRole("button", { name: "With visible title & message" })).toBeFocused()
    await page.waitForTimeout(50)
    await expect(page.getByRole("button", { name: "With visible title & message" })).toBeFocused()
  })

  test("axe: no blocking accessibility violations (HIG-warn policy)", { tag: ["@safari", "@firefox"] }, async ({
    page,
  }) => {
    await page.goto(STORY)
    await page.getByRole("button", { name: "Show actions" }).click()
    await expect(page.getByRole("menu")).toBeVisible()
    const blocking = await runAxeWithHigPolicy(page, ".lq-action-sheet")
    expect(blocking).toEqual([])
  })

  test("forced-colors: a menu item keeps a visible focus ring (WCAG 2.4.7)", async ({ page }) => {
    await page.goto(STORY)
    await page.getByRole("button", { name: "Show actions" }).click()
    await expect(page.getByRole("menu")).toBeVisible()
    await expectForcedColorsFocusRing(page, page.getByRole("menuitem", { name: "Take Photo" }))
  })

  for (const vp of VIEWPORTS) {
    test(`screenshot baseline (${vp.name})`, { tag: "@visual" }, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" })
      await page.setViewportSize({ width: vp.width, height: vp.height })
      await page.goto(STORY)
      await page.getByRole("button", { name: "Show actions" }).click()
      await expect(page.getByRole("menu")).toBeVisible()
      await expect(page).toHaveScreenshot(`action-sheet-default-${vp.name}.png`, {
        maxDiffPixelRatio: 0.005,
        maxDiffPixels: 100,
      })
    })
  }

  // Per-state baselines (L17 / state_baselines): a keyboard-focused menuitem and
  // a menu carrying a disabled (dimmed) row.
  test("screenshot baseline (focused)", { tag: "@visual" }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.setViewportSize({ width: 768, height: 600 })
    await page.goto(STORY)
    await page.getByRole("button", { name: "Show actions" }).click()
    await expect(page.getByRole("menu")).toBeVisible()
    await page.keyboard.press("ArrowDown") // keyboard nav → :focus-visible ring shows
    await expect(page).toHaveScreenshot("action-sheet-focused-md.png", { maxDiffPixelRatio: 0.005, maxDiffPixels: 100 })
  })

  test("screenshot baseline (action-disabled)", { tag: "@visual" }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.setViewportSize({ width: 768, height: 600 })
    await page.goto(STORY)
    await page.getByRole("button", { name: "Roles" }).click()
    await expect(page.getByRole("menu")).toBeVisible()
    await expect(page).toHaveScreenshot("action-sheet-disabled-md.png", {
      maxDiffPixelRatio: 0.005,
      maxDiffPixels: 100,
    })
  })

  // Representative per-engine visual states (audit §6.9): one default-state
  // capture each in WebKit and Firefox, NOT the full 5-viewport matrix — the
  // per-project `snapshotPathTemplate` segment already isolates these from the
  // Chromium `visual` baselines, so neither collides nor overwrites the other.
  test("screenshot baseline (webkit default)", { tag: ["@visual", "@safari"] }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.setViewportSize({ width: 768, height: 600 })
    await page.goto(STORY)
    await page.getByRole("button", { name: "Show actions" }).click()
    await expect(page.getByRole("menu")).toBeVisible()
    await expect(page).toHaveScreenshot("action-sheet-default-md.png", {
      maxDiffPixelRatio: 0.01,
      maxDiffPixels: 200,
    })
  })

  test("screenshot baseline (firefox default)", { tag: ["@visual", "@firefox"] }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.setViewportSize({ width: 768, height: 600 })
    await page.goto(STORY)
    await page.getByRole("button", { name: "Show actions" }).click()
    await expect(page.getByRole("menu")).toBeVisible()
    await expect(page).toHaveScreenshot("action-sheet-default-md.png", {
      maxDiffPixelRatio: 0.01,
      maxDiffPixels: 200,
    })
  })
})
