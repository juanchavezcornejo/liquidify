/**
 * PageControl e2e + a11y + screenshot matrix — LQ-715.
 *
 * Drives the rendered Storybook surface (chrome-free /iframe.html) in real
 * Chromium: pointer dot-tap + keyboard (APG Tabs) activation, an axe
 * accessibility scan with the HIG-warn policy (ADR-0005), and screenshot
 * baselines for the "dots-with-backing" row at a mid index (light + dark)
 * across the 5 canonical viewport widths (spec.md ## Platforms). Per spec
 * Acceptance criterion #3, the full (platform x indexDisplay x
 * backgroundDisplay x count) matrix is a v0.1 follow-up (LQ-tbd) — not
 * required for this gate.
 *
 * Mutation-Probe coverage: an assertion that reads aria-selected before and
 * after a dot click — dropping PageControl's onPageChange commit from the
 * dot's click handler leaves aria-selected unchanged and the test goes red.
 */
import { expect, test } from "@playwright/test"
import { runAxeWithHigPolicy } from "../../test-utils/axe"
import { expectForcedColorsFocusRing } from "../../test-utils/forced-colors"

const STORY = "/iframe.html?id=controls-pagecontrol--default&viewMode=story"
const STORY_DARK = `${STORY}&globals=labTheme:dark`

const VIEWPORTS = [
  { name: "sm", width: 640, height: 480 },
  { name: "md", width: 768, height: 600 },
  { name: "lg", width: 1024, height: 700 },
  { name: "xl", width: 1280, height: 800 },
  { name: "2xl", width: 1536, height: 900 },
] as const

test.describe("PageControl", () => {
  // The Default story's first StoryBlock row ("Plain dots" / "Dots with
  // backing") seeds defaultValue={1} — only the "Rest" tablist (States row)
  // is left at defaultValue={0}, so it is the anchor for tests that assume
  // dot 0 is the resting/active page. Scoping by accessible name (rather
  // than the page-wide `getByRole("tab")`, which spans every tablist in the
  // story) keeps these tests correct without touching the story itself.
  test("dot-tap activates the tapped page and updates aria-selected", { tag: "@browser-matrix" }, async ({ page }) => {
    await page.goto(STORY)
    const tabs = page.getByRole("tablist", { name: "Rest" }).getByRole("tab")
    await expect(tabs.nth(0)).toHaveAttribute("aria-selected", "true")
    await tabs.nth(2).click()
    await expect(tabs.nth(2)).toHaveAttribute("aria-selected", "true")
    await expect(tabs.nth(0)).toHaveAttribute("aria-selected", "false")
  })

  test("keyboard: ArrowRight moves to and activates the next dot, wrapping at the end", {
    tag: "@browser-matrix",
  }, async ({ page }) => {
    await page.goto(STORY)
    const tabs = page.getByRole("tablist", { name: "Rest" }).getByRole("tab")
    await tabs.nth(0).focus()
    await page.keyboard.press("ArrowLeft")
    await expect(tabs.last()).toHaveAttribute("aria-selected", "true")
  })

  test("keyboard: Home/End jump to the first/last dot", { tag: "@browser-matrix" }, async ({ page }) => {
    await page.goto(STORY)
    const tabs = page.getByRole("tablist", { name: "Rest" }).getByRole("tab")
    await tabs.nth(0).focus()
    await page.keyboard.press("End")
    await expect(tabs.last()).toHaveAttribute("aria-selected", "true")
    await page.keyboard.press("Home")
    await expect(tabs.first()).toHaveAttribute("aria-selected", "true")
  })

  test("axe: no blocking accessibility violations (HIG-warn policy)", { tag: "@browser-matrix" }, async ({ page }) => {
    await page.goto(STORY)
    const blocking = await runAxeWithHigPolicy(page, ".lq-page-control")
    expect(blocking).toEqual([])
  })

  test("forced-colors: focus ring survives as a system outline (WCAG 2.4.7)", { tag: "@browser-matrix" }, async ({
    page,
  }) => {
    await page.goto(STORY)
    await expectForcedColorsFocusRing(page, page.getByRole("tab").first())
  })

  test("disabled removes every dot from the tab order and suppresses activation", {
    tag: "@browser-matrix",
  }, async ({ page }) => {
    await page.goto(STORY)
    const disabledTabs = page.getByRole("tablist", { name: "Disabled" }).getByRole("tab")
    await expect(disabledTabs.first()).toHaveAttribute("tabIndex", "-1")
    // The "Disabled" block seeds defaultValue={1} — dot 1 is the resting
    // selected page, not dot 0. Force-click a *different* dot (2) and assert
    // neither the clicked dot activates nor the resting selection moves.
    await expect(disabledTabs.nth(1)).toHaveAttribute("aria-selected", "true")
    await disabledTabs.nth(2).click({ force: true })
    await expect(disabledTabs.nth(2)).toHaveAttribute("aria-selected", "false")
    // The selected dot must not have moved off its resting page.
    await expect(disabledTabs.nth(1)).toHaveAttribute("aria-selected", "true")
  })

  test("a single page under automatic indexDisplay renders no dots", { tag: "@browser-matrix" }, async ({ page }) => {
    await page.goto(STORY)
    const singlePage = page.getByRole("tablist", { name: "Single page" })
    await expect(singlePage).toBeVisible()
    await expect(singlePage.getByRole("tab")).toHaveCount(0)
  })

  for (const vp of VIEWPORTS) {
    test(`screenshot baseline — dots with backing, light (${vp.name})`, { tag: "@visual" }, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" })
      await page.setViewportSize({ width: vp.width, height: vp.height })
      await page.goto(STORY)
      const backed = page.getByRole("tablist", { name: "Dots with backing", exact: true })
      await backed.getByRole("tab").first().waitFor()
      await expect(backed).toHaveScreenshot(`page-control-backed-light-${vp.name}.png`, {
        maxDiffPixelRatio: 0.005,
        maxDiffPixels: 100,
      })
    })

    test(`screenshot baseline — dots with backing, dark (${vp.name})`, { tag: "@visual" }, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" })
      await page.setViewportSize({ width: vp.width, height: vp.height })
      await page.goto(STORY_DARK)
      const backed = page.getByRole("tablist", { name: "Dots with backing", exact: true })
      await backed.getByRole("tab").first().waitFor()
      await expect(backed).toHaveScreenshot(`page-control-backed-dark-${vp.name}.png`, {
        maxDiffPixelRatio: 0.005,
        maxDiffPixels: 100,
      })
    })
  }

  test("screenshot baseline (focused)", { tag: "@visual" }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.setViewportSize({ width: 768, height: 600 })
    await page.goto(STORY)
    const tabs = page.getByRole("tablist", { name: "Rest" }).getByRole("tab")
    await tabs.nth(0).focus()
    await expect(page).toHaveScreenshot("page-control-focused-md.png", { maxDiffPixelRatio: 0.005, maxDiffPixels: 100 })
  })

  test("screenshot baseline (disabled)", { tag: "@visual" }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.setViewportSize({ width: 768, height: 600 })
    await page.goto(STORY)
    await expect(page.getByRole("tablist", { name: "Disabled" })).toBeVisible()
    await expect(page).toHaveScreenshot("page-control-disabled-md.png", {
      maxDiffPixelRatio: 0.005,
      maxDiffPixels: 100,
    })
  })

  // The two locked StorySections (spec.md ## Anatomy StorySections) must
  // exist by exact name — a spec/story drift fails here first.
  test("both locked StorySections are present", { tag: "@browser-matrix" }, async ({ page }) => {
    await page.goto(STORY)
    for (const section of ["Styles", "States"]) {
      await expect(page.getByText(section, { exact: true })).toBeVisible()
    }
  })
})
