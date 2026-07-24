/**
 * Banner e2e + a11y + screenshot matrix — LQ-751 (Phase 5).
 *
 * Drives the rendered Storybook surface (chrome-free /iframe.html) in real
 * Chromium: the open `info` banner (title + message + one action + dismiss)
 * across the five viewport widths, per-severity role derivation
 * (`warning`/`error` → `role="alert"`, `success` → `role="status"`), an
 * `action-disabled` baseline, an axe accessibility scan (ADR-0005 HIG-warn
 * policy), and a forced-colors focus-ring check on the dismiss control.
 *
 * Mutation-Probe coverage (future implementation commit): an assertion that
 * the bar is gone after pressing dismiss — dropping Banner's
 * `onOpenChange(false)` wiring after the dismiss press leaves the bar mounted
 * and this test goes red.
 *
 * Pre-implementation status (component-agent-preamble §5, TDD red): the
 * skeleton `Banner` behind these stories renders the title only and ignores
 * `status` / `message` / `actions` / `dismissible` / `open`, so every test
 * below is expected to fail until `/implement` lands.
 */
import { expect, test } from "@playwright/test"
import { runAxeWithHigPolicy } from "../../test-utils/axe"
import { expectForcedColorsFocusRing } from "../../test-utils/forced-colors"

const STORY = "/iframe.html?id=presentational-banner--default&viewMode=story"

const VIEWPORTS = [
  { name: "sm", width: 640, height: 480 },
  { name: "md", width: 768, height: 600 },
  { name: "lg", width: 1024, height: 700 },
  { name: "xl", width: 1280, height: 800 },
  { name: "2xl", width: 1536, height: 900 },
] as const

test.describe("Banner", () => {
  // The gallery's "States & Content" StoryBlock (spec-locked) carries two
  // "Upload failed" banners — one with an enabled Retry action, one with it
  // disabled — plus a "Styles" StoryBlock with five more implicit/explicit
  // `status="info"` bars. Scope every locator to the one bar with an enabled
  // Retry action so `bar`/button queries stay a single-element match instead
  // of resolving ambiguously across the gallery (Playwright strict mode).
  const openInfoBar = (page: import("@playwright/test").Page) =>
    page.locator(".lq-banner").filter({ has: page.getByRole("button", { name: "Retry", disabled: false }) })

  test("renders the open info banner with title, message, action, and dismiss", async ({ page }) => {
    await page.goto(STORY)
    const bar = openInfoBar(page)
    await expect(bar).toBeVisible()
    await expect(bar).toContainText("Upload failed")
    await expect(bar.getByRole("button", { name: "Retry" })).toBeVisible()
    await expect(bar.getByRole("button", { name: "Dismiss" })).toBeVisible()
  })

  test("dismiss: pressing the dismiss control removes the banner", async ({ page }) => {
    await page.goto(STORY)
    const bar = openInfoBar(page)
    await expect(bar).toBeVisible()
    await bar.getByRole("button", { name: "Dismiss" }).click()
    await expect(bar).toHaveCount(0)
  })

  test("action-press: activating an action runs onPress and the banner stays open (no auto-close)", async ({
    page,
  }) => {
    await page.goto(STORY)
    const bar = openInfoBar(page)
    await bar.getByRole("button", { name: "Retry" }).click()
    await expect(bar).toBeVisible()
  })

  test("role: warning/error severities expose role=alert", async ({ page }) => {
    await page.goto(STORY)
    const warning = page.locator('.lq-banner[data-status="warning"]')
    await expect(warning).toHaveAttribute("role", "alert")
    const error = page.locator('.lq-banner[data-status="error"]')
    await expect(error).toHaveAttribute("role", "alert")
  })

  test("role: success/info/neutral severities expose role=status", async ({ page }) => {
    await page.goto(STORY)
    const success = page.locator('.lq-banner[data-status="success"]')
    await expect(success).toHaveAttribute("role", "status")
    // Multiple `status="info"` bars exist in the gallery (default-status bars
    // in "States & Content" plus the explicit one in "Styles") — narrow to
    // the "Styles" block's, identified by its unique message text.
    const info = page.locator('.lq-banner[data-status="info"]').filter({ hasText: "Info message." })
    await expect(info).toHaveAttribute("role", "status")
  })

  test("axe: no blocking accessibility violations (HIG-warn policy)", async ({ page }) => {
    await page.goto(STORY)
    const blocking = await runAxeWithHigPolicy(page, ".lq-banner")
    expect(blocking).toEqual([])
  })

  test("forced-colors: the dismiss control keeps a visible focus ring (WCAG 2.4.7)", async ({ page }) => {
    await page.goto(STORY)
    await expectForcedColorsFocusRing(page, page.getByRole("button", { name: "Dismiss" }).first())
  })

  for (const vp of VIEWPORTS) {
    test(`screenshot baseline (${vp.name})`, { tag: "@visual" }, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" })
      await page.setViewportSize({ width: vp.width, height: vp.height })
      await page.goto(STORY)
      await expect(page.locator(".lq-banner").first()).toBeVisible()
      await expect(page).toHaveScreenshot(`banner-default-${vp.name}.png`, {
        maxDiffPixelRatio: 0.005,
        maxDiffPixels: 100,
      })
    })
  }

  test("screenshot baseline (warning)", { tag: "@visual" }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.setViewportSize({ width: 768, height: 600 })
    await page.goto(STORY)
    await expect(page.locator('.lq-banner[data-status="warning"]')).toBeVisible()
    await expect(page).toHaveScreenshot("banner-warning-md.png", { maxDiffPixelRatio: 0.005, maxDiffPixels: 100 })
  })

  test("screenshot baseline (error)", { tag: "@visual" }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.setViewportSize({ width: 768, height: 600 })
    await page.goto(STORY)
    await expect(page.locator('.lq-banner[data-status="error"]')).toBeVisible()
    await expect(page).toHaveScreenshot("banner-error-md.png", { maxDiffPixelRatio: 0.005, maxDiffPixels: 100 })
  })

  test("screenshot baseline (focused)", { tag: "@visual" }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.setViewportSize({ width: 768, height: 600 })
    await page.goto(STORY)
    const bar = openInfoBar(page)
    await bar.getByRole("button", { name: "Retry" }).click()
    await page.keyboard.press("Tab") // keyboard modality → :focus-visible ring shows
    await expect(page).toHaveScreenshot("banner-focused-md.png", { maxDiffPixelRatio: 0.005, maxDiffPixels: 100 })
  })

  test("screenshot baseline (action-disabled)", { tag: "@visual" }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.setViewportSize({ width: 768, height: 600 })
    await page.goto(STORY)
    const disabled = page.getByRole("button", { name: "Retry", disabled: true })
    await expect(disabled).toBeVisible()
    await expect(page).toHaveScreenshot("banner-disabled-md.png", { maxDiffPixelRatio: 0.005, maxDiffPixels: 100 })
  })
})
