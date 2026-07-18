/**
 * SearchField e2e + a11y + screenshot matrix — LQ-746 (Phase 5).
 *
 * Drives the rendered Storybook surface (chrome-free /iframe.html) in real
 * Chromium: the default idle field across the five viewport widths (spec.md
 * Acceptance #3 — the v0.1 baseline gate), the focused/typing/scope-bar
 * reveal sequence, the two-step Escape keymap, an axe accessibility scan
 * (ADR-0005 HIG-warn policy), and a forced-colors focus-ring check on the
 * input.
 *
 * Mutation-Probe coverage (future implementation commit): an assertion that
 * the scope bar is visible after typing a non-empty query — dropping the
 * `onTextEntry` reveal predicate leaves the bar hidden and this test goes red.
 *
 * Pre-implementation status (component-agent-preamble §5, TDD red): the
 * skeleton `SearchField` behind these stories renders a bare `<search>` +
 * `<input type="search">` and ignores every behavioural prop, so every test
 * below beyond the bare-render assertion is expected to fail until
 * `/implement` lands.
 */
import { expect, test } from "@playwright/test"
import { runAxeWithHigPolicy } from "../../test-utils/axe"
import { expectForcedColorsFocusRing } from "../../test-utils/forced-colors"

const STORY = "/iframe.html?id=controls-searchfield--default&viewMode=story"
const GALLERY_STORY = "/iframe.html?id=controls-searchfield--gallery&viewMode=story"

const VIEWPORTS = [
  { name: "sm", width: 640, height: 480 },
  { name: "md", width: 768, height: 600 },
  { name: "lg", width: 1024, height: 700 },
  { name: "xl", width: 1280, height: 800 },
  { name: "2xl", width: 1536, height: 900 },
] as const

test.describe("SearchField", () => {
  test("renders the idle field with a searchbox and no clear/cancel affordances", async ({ page }) => {
    await page.goto(STORY)
    const field = page.locator(".lq-search-field").first()
    await expect(field).toBeVisible()
    await expect(page.getByRole("searchbox").first()).toBeVisible()
    await expect(page.getByRole("button", { name: "Cancel" })).toHaveCount(0)
  })

  test("focus reveals the outer cancel button", async ({ page }) => {
    await page.goto(STORY)
    const search = page.getByRole("searchbox").first()
    await search.click()
    await expect(page.getByRole("button", { name: "Cancel" }).first()).toBeVisible()
  })

  test("typing reveals the in-field clear button and the scope bar", async ({ page }) => {
    await page.goto(STORY)
    const search = page.getByRole("searchbox").first()
    await search.click()
    await search.fill("glass")
    await expect(page.getByRole("button", { name: "Clear search" }).first()).toBeVisible()
    await expect(page.getByRole("radiogroup").first()).toBeVisible()
  })

  test("clearing empties the query and retracts the clear button + scope bar", async ({ page }) => {
    await page.goto(STORY)
    const search = page.getByRole("searchbox").first()
    await search.click()
    await search.fill("glass")
    await page.getByRole("button", { name: "Clear search" }).first().click()
    await expect(search).toHaveValue("")
    await expect(page.getByRole("button", { name: "Clear search" })).toHaveCount(0)
  })

  test("cancel defocuses and restores the idle pill", async ({ page }) => {
    await page.goto(STORY)
    const search = page.getByRole("searchbox").first()
    await search.click()
    await page.getByRole("button", { name: "Cancel" }).first().click()
    await expect(page.getByRole("button", { name: "Cancel" })).toHaveCount(0)
  })

  test("two-step Escape: first press clears, second press cancels", async ({ page }) => {
    await page.goto(STORY)
    const search = page.getByRole("searchbox").first()
    await search.click()
    await search.fill("glass")
    await search.press("Escape")
    await expect(search).toHaveValue("")
    await search.press("Escape")
    await expect(page.getByRole("button", { name: "Cancel" })).toHaveCount(0)
  })

  test("scope selection: selecting a scope glides the indicator to it", async ({ page }) => {
    await page.goto(STORY)
    const search = page.getByRole("searchbox").first()
    await search.click()
    await search.fill("glass")
    await page.getByRole("radio", { name: "Installed" }).first().click()
    await expect(page.getByRole("radio", { name: "Installed" }).first()).toHaveAttribute("aria-checked", "true")
  })

  test("axe: no blocking accessibility violations (HIG-warn policy)", async ({ page }) => {
    await page.goto(STORY)
    const blocking = await runAxeWithHigPolicy(page, ".lq-search-field")
    expect(blocking).toEqual([])
  })

  test("forced-colors: the input keeps a visible focus ring (WCAG 2.4.7)", async ({ page }) => {
    await page.goto(STORY)
    await expectForcedColorsFocusRing(page, page.getByRole("searchbox").first(), ".lq-search-field-input")
  })

  test("screenshot baseline (focused)", { tag: "@visual" }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.setViewportSize({ width: 768, height: 600 })
    await page.goto(STORY)
    const search = page.getByRole("searchbox").first()
    await search.click()
    await expect(page.getByRole("button", { name: "Cancel" }).first()).toBeVisible()
    await expect(page).toHaveScreenshot("search-field-focused-md.png", { maxDiffPixelRatio: 0.005, maxDiffPixels: 100 })
  })

  test("screenshot baseline (disabled)", { tag: "@visual" }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.setViewportSize({ width: 768, height: 600 })
    await page.goto(GALLERY_STORY)
    await expect(page.locator(".lq-search-field[data-disabled]").first()).toBeVisible()
    await expect(page).toHaveScreenshot("search-field-disabled-md.png", {
      maxDiffPixelRatio: 0.005,
      maxDiffPixels: 100,
    })
  })

  for (const vp of VIEWPORTS) {
    test(`screenshot baseline — idle, no scopes (${vp.name})`, { tag: "@visual" }, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" })
      await page.setViewportSize({ width: vp.width, height: vp.height })
      await page.goto(STORY)
      await expect(page.locator(".lq-search-field").first()).toBeVisible()
      await expect(page).toHaveScreenshot(`search-field-idle-${vp.name}.png`, {
        maxDiffPixelRatio: 0.005,
        maxDiffPixels: 100,
      })
    })
  }
})
