/**
 * DatePicker e2e + a11y + screenshot matrix — LQ-738.
 *
 * Drives the rendered Storybook surface (chrome-free /iframe.html) in real
 * Chromium: pointer day selection, month-chevron navigation, keyboard grid
 * navigation, an axe accessibility scan including expanded wheel contrast,
 * a forced-colors focus-ring proof (A17/WCAG 2.4.7), and screenshot baselines
 * across the platform × viewport matrix declared in spec.md ## Platforms.
 * Baselines land under tests/__screenshots__/ (playwright.config
 * snapshotPathTemplate). Grading is against the reference screenshot
 * documented in tmp/refs/date-picker/understand.md, not a refs/sim/
 * date-picker/ render (spec ## Out of scope — the simulator-reference
 * pipeline was explicitly skipped for this design-driven build).
 *
 * Mutation-Probe coverage: an assertion that reads aria-selected before and
 * after clicking a day — replacing `selectDay`'s `commit(date)` call with a
 * no-op leaves aria-selected unchanged and the test goes red.
 *
 * Browser matrix (audit §6.9/§9): the behavioural + a11y tests carry
 * `@safari`/`@firefox` tags so `visual-webkit`/`visual-firefox`
 * (playwright.config project `grep`) exercise the same click/chevron/grid-
 * keyboard-nav/axe/forced-colors contract on WebKit and Firefox, not just
 * Chromium. The full 5-viewport screenshot matrix (plus the disabled/focused
 * state baselines) stays Chromium-only; one representative per-engine
 * visual state is added instead of regenerating the whole matrix.
 */

import AxeBuilder from "@axe-core/playwright"
import { expect, test } from "@playwright/test"
import { expectForcedColorsFocusRing } from "../../test-utils/forced-colors"

const STORY = "/iframe.html?id=controls-datepicker--default&viewMode=story"

const VIEWPORTS = [
  { name: "sm", width: 640, height: 480 },
  { name: "md", width: 768, height: 600 },
  { name: "lg", width: 1024, height: 700 },
  { name: "xl", width: 1280, height: 800 },
  { name: "2xl", width: 1536, height: 900 },
] as const

for (const theme of ["light", "dark"] as const) {
  test.describe(`DatePicker ${theme}`, () => {
    test.use({ colorScheme: theme })
    // Pin the story theme and use a solid backdrop so the calendar remains the
    // subject of the snapshots, including where it refracts the background.
    const story = `${STORY}&globals=labTheme:${theme};labBackground:none`
    test("clicking a day selects it (aria-selected moves)", { tag: ["@safari", "@firefox"] }, async ({ page }) => {
      await page.goto(story)
      const grid = page.getByRole("grid", { name: "September 2021" }).first()
      const day23 = grid.getByRole("gridcell", { name: "23 September 2021", exact: true })
      const day5 = grid.getByRole("gridcell", { name: "5 September 2021", exact: true })
      await expect(day23).toHaveAttribute("aria-selected", "true")
      await expect(day5).toHaveAttribute("aria-selected", "false")
      await day5.click()
      await expect(day5).toHaveAttribute("aria-selected", "true")
      await expect(day23).toHaveAttribute("aria-selected", "false")
    })

    test("chevrons navigate the visible month without changing the selection", {
      tag: ["@safari", "@firefox"],
    }, async ({ page }) => {
      await page.goto(story)
      // The "Styles" section's calendar is the first .lq-date-picker on the page.
      const picker = page.locator(".lq-date-picker").first()
      await picker.getByRole("button", { name: "Next month" }).click()
      await expect(picker.getByRole("grid", { name: "October 2021" })).toBeVisible()
      await picker.getByRole("button", { name: "Previous month" }).click()
      await expect(picker.getByRole("grid", { name: "September 2021" })).toBeVisible()
      await expect(picker.getByRole("gridcell", { name: "23 September 2021" })).toHaveAttribute("aria-selected", "true")
    })

    test("keyboard grid navigation moves the roving-tabindex stop with the arrow keys", {
      tag: ["@safari", "@firefox"],
    }, async ({ page }) => {
      await page.goto(story)
      // This composite story deliberately autofocuses its focused example on
      // mount. Let that setup finish before testing a different calendar.
      await expect(page.getByRole("group", { name: "Focused example" }).locator('[tabindex="0"]')).toBeFocused()
      const day23 = page
        .getByRole("grid", { name: "September 2021" })
        .first()
        .getByRole("gridcell", { name: "23 September 2021" })
      await day23.focus()
      await page.keyboard.press("ArrowRight")
      const day24 = page.getByRole("gridcell", { name: "24 September 2021" }).first()
      await expect(day24).toHaveAttribute("tabindex", "0")
      await page.keyboard.press("Enter")
      await expect(day24).toHaveAttribute("aria-selected", "true")
    })

    test("axe: calendar and expanded month/year wheels pass contrast", { tag: ["@safari", "@firefox"] }, async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: "reduce" })
      await page.goto(story)
      // Give axe the lab's solid backdrop on an ancestor it can inspect in each engine.
      await page.addStyleTag({ content: "[data-lab-pane] { background-color: light-dark(white, black); }" })
      const expanded = page.getByRole("group", { name: "Expanded example" })
      await expect(expanded.getByRole("listbox", { name: "Month", exact: true })).toBeVisible()
      await expect(expanded.getByRole("listbox", { name: "Year", exact: true })).toBeVisible()
      const results = await new AxeBuilder({ page }).include(".lq-date-picker").analyze()
      expect(results.violations).toEqual([])
    })

    test("forced-colors: focused day cell focus ring survives as a system outline (WCAG 2.4.7)", {
      tag: ["@safari", "@firefox"],
    }, async ({ page }) => {
      await page.goto(story)
      await expect(page.getByRole("group", { name: "Focused example" }).locator('[tabindex="0"]')).toBeFocused()
      const day23 = page
        .getByRole("grid", { name: "September 2021" })
        .first()
        .getByRole("gridcell", { name: "23 September 2021" })
      await expectForcedColorsFocusRing(page, day23)
    })

    test("forced-colors: chevron button focus ring survives as a system outline (WCAG 2.4.7)", {
      tag: ["@safari", "@firefox"],
    }, async ({ page }) => {
      await page.goto(story)
      await expect(page.getByRole("group", { name: "Focused example" }).locator('[tabindex="0"]')).toBeFocused()
      const nextButton = page.getByRole("button", { name: "Next month" }).first()
      await expectForcedColorsFocusRing(page, nextButton)
    })

    // Per-state visual baselines (state_baselines gate) — the States & Content
    // StorySection's disabled and focused examples.
    test("state baseline: disabled", { tag: "@visual" }, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" })
      await page.goto(story)
      const picker = page.getByRole("group", { name: "Disabled example" })
      await picker.scrollIntoViewIfNeeded()
      await expect(picker).toHaveScreenshot(`date-picker-disabled-${theme}.png`, {
        maxDiffPixelRatio: 0.005,
        maxDiffPixels: 100,
      })
    })

    test("state baseline: focused", { tag: "@visual" }, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" })
      await page.goto(story)
      const picker = page.getByRole("group", { name: "Focused example" })
      await expect(picker.locator('[tabindex="0"]')).toBeFocused()
      await picker.scrollIntoViewIfNeeded()
      await expect(picker).toHaveScreenshot(`date-picker-focused-${theme}.png`, {
        maxDiffPixelRatio: 0.005,
        maxDiffPixels: 100,
      })
    })

    test("state baseline: expanded", { tag: "@visual" }, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" })
      await page.goto(story)
      const picker = page.getByRole("group", { name: "Expanded example" })
      await expect(picker.getByRole("listbox", { name: "Month", exact: true })).toBeVisible()
      await expect(picker).toHaveScreenshot(`date-picker-expanded-${theme}.png`, {
        maxDiffPixelRatio: 0.005,
        maxDiffPixels: 100,
      })
    })

    for (const vp of VIEWPORTS) {
      test(`screenshot baseline (${vp.name})`, { tag: "@visual" }, async ({ page }) => {
        await page.emulateMedia({ reducedMotion: "reduce" })
        await page.setViewportSize({ width: vp.width, height: vp.height })
        await page.goto(story)
        const picker = page.locator(".lq-date-picker").first()
        await expect(picker).toHaveScreenshot(`date-picker-default-${vp.name}-${theme}.png`, {
          maxDiffPixelRatio: 0.005,
          maxDiffPixels: 100,
        })
      })
    }

    // Representative per-engine visual states (audit §6.9/§9): one baseline
    // each for WebKit and Firefox in their own `{projectName}`-scoped folder
    // via snapshotPathTemplate — never collides with, and never regenerates,
    // the Chromium `visual` baselines above. Not part of GATE_PROJECTS.
    test("state baseline (WebKit): default calendar grid", { tag: ["@visual", "@safari"] }, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" })
      await page.setViewportSize({ width: 768, height: 600 })
      await page.goto(story)
      const picker = page.locator(".lq-date-picker").first()
      await expect(picker).toHaveScreenshot(`date-picker-webkit-md-${theme}.png`, {
        maxDiffPixelRatio: 0.005,
        maxDiffPixels: 100,
      })
    })

    test("state baseline (Firefox): default calendar grid", { tag: ["@visual", "@firefox"] }, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" })
      await page.setViewportSize({ width: 768, height: 600 })
      await page.goto(story)
      const picker = page.locator(".lq-date-picker").first()
      await expect(picker).toHaveScreenshot(`date-picker-firefox-md-${theme}.png`, {
        maxDiffPixelRatio: 0.005,
        maxDiffPixels: 100,
      })
    })
  })
}
