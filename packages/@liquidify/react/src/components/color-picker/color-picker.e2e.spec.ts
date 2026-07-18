/**
 * ColorPicker e2e + a11y + screenshot matrix — LQ-725.
 *
 * Drives the rendered Storybook surface (chrome-free /iframe.html) in real
 * Chromium: the well click/keyboard open path, an axe accessibility scan
 * (HIG-warn policy, ADR-0005), and the acceptance-criterion-3 screenshot
 * baseline — the default labelled well (closed/rest) captured across the 5
 * viewport widths declared in spec.md `## Platforms`. Full (label-form ×
 * supportsOpacity × state × platform) matrix coverage, and device-emulated
 * ios/ipados projects, are the v0.1 follow-up spec.md calls out (LQ-tbd) —
 * this phase's e2e scope matches that acceptance criterion exactly.
 *
 * Mutation-Probe coverage: the "opens on well click" assertion reads
 * `role=dialog` presence before/after a click — making the well's onClick a
 * no-op leaves the dialog absent and the test goes red.
 */
import { expect, test } from "@playwright/test"
import { runAxeWithHigPolicy } from "../../test-utils/axe"
import { expectForcedColorsFocusRing } from "../../test-utils/forced-colors"

const STORY = "/iframe.html?id=controls-colorpicker--default&viewMode=story"
const STORY_DARK = `${STORY}&globals=labTheme:dark`

const VIEWPORTS = [
  { name: "sm", width: 640, height: 480 },
  { name: "md", width: 768, height: 600 },
  { name: "lg", width: 1024, height: 700 },
  { name: "xl", width: 1280, height: 800 },
  { name: "2xl", width: 1536, height: 900 },
] as const

test.describe("ColorPicker", () => {
  // The `default` story also renders two OTHER pickers with `defaultOpen`
  // ("Open", "Opaque only"): clicking the "Stroke" well is a genuine
  // outside-pointerdown for both, so they correctly dismiss (and briefly
  // co-exist in the DOM at `data-state="closed"` through their bloom-out
  // exit animation) alongside the "Stroke" sheet opening. Scoping the
  // `dialog` role query to the accessible name under test keeps these
  // assertions about the Stroke well only, immune to that sibling churn.
  test("opens the picker sheet on well click", { tag: "@browser-matrix" }, async ({ page }) => {
    await page.goto(STORY)
    const well = page.getByRole("button", { name: "Stroke" })
    await expect(page.getByRole("dialog", { name: "Stroke" })).toHaveCount(0)
    await well.click()
    await expect(page.getByRole("dialog", { name: "Stroke" })).toBeVisible()
  })

  test("Escape closes the sheet and restores focus to the well", { tag: "@browser-matrix" }, async ({ page }) => {
    await page.goto(STORY)
    const well = page.getByRole("button", { name: "Stroke" })
    await well.click()
    await expect(page.getByRole("dialog", { name: "Stroke" })).toBeVisible()
    await page.keyboard.press("Escape")
    await expect(page.getByRole("dialog", { name: "Stroke" })).toHaveCount(0)
    await expect(well).toBeFocused()
  })

  test("axe: no blocking accessibility violations while closed (HIG-warn policy)", { tag: "@browser-matrix" }, async ({
    page,
  }) => {
    await page.goto(STORY)
    const blocking = await runAxeWithHigPolicy(page, ".lq-color-picker")
    expect(blocking).toEqual([])
  })

  test("axe: no blocking accessibility violations while open (HIG-warn policy)", { tag: "@browser-matrix" }, async ({
    page,
  }) => {
    await page.goto(STORY)
    await page.getByRole("button", { name: "Stroke" }).click()
    const blocking = await runAxeWithHigPolicy(page, '[role="dialog"]')
    expect(blocking).toEqual([])
  })

  test("forced-colors: focus ring survives as a system outline (WCAG 2.4.7)", { tag: "@browser-matrix" }, async ({
    page,
  }) => {
    await page.goto(STORY)
    await expectForcedColorsFocusRing(page, page.getByRole("button", { name: "Stroke" }))
  })

  // Acceptance criterion 3: the default labelled well, closed/rest, light +
  // dark, captured on Chromium across the five viewport widths as
  // full-viewport screenshots (maxDiffPixelRatio ≤ 0.005).
  for (const vp of VIEWPORTS) {
    test(`screenshot baseline — light (${vp.name})`, { tag: "@visual" }, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" })
      await page.setViewportSize({ width: vp.width, height: vp.height })
      await page.goto(STORY)
      await page.getByRole("button", { name: "Stroke" }).first().waitFor()
      await expect(page).toHaveScreenshot(`color-picker-default-light-${vp.name}.png`, {
        maxDiffPixelRatio: 0.005,
        maxDiffPixels: 100,
      })
    })

    // Dark is a Storybook toolbar global (`labTheme`), not the OS
    // `prefers-color-scheme` media feature — the LabDecorator drives the
    // Theme provider from `globals=labTheme:dark` in the story URL (see the
    // sibling `page-control` baseline for the same convention); emulating
    // `colorScheme` alone leaves the story rendering its default (light)
    // theme and produces a byte-identical "dark" baseline.
    test(`screenshot baseline — dark (${vp.name})`, { tag: "@visual" }, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" })
      await page.setViewportSize({ width: vp.width, height: vp.height })
      await page.goto(STORY_DARK)
      await page.getByRole("button", { name: "Stroke" }).first().waitFor()
      await expect(page).toHaveScreenshot(`color-picker-default-dark-${vp.name}.png`, {
        maxDiffPixelRatio: 0.005,
        maxDiffPixels: 100,
      })
    })
  }

  test("screenshot baseline (focused)", { tag: "@visual" }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.setViewportSize({ width: 768, height: 600 })
    await page.goto(STORY)
    const well = page.getByRole("button", { name: "Stroke" })
    await page.keyboard.press("Tab") // keyboard modality → :focus-visible ring shows
    await well.focus()
    await expect(page).toHaveScreenshot("color-picker-focused-md.png", { maxDiffPixelRatio: 0.005, maxDiffPixels: 100 })
  })

  test("screenshot baseline (disabled)", { tag: "@visual" }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.setViewportSize({ width: 768, height: 600 })
    await page.goto(STORY)
    await expect(page.getByRole("button", { name: "Disabled" })).toBeDisabled()
    await expect(page).toHaveScreenshot("color-picker-disabled-md.png", {
      maxDiffPixelRatio: 0.005,
      maxDiffPixels: 100,
    })
  })

  // The three locked StorySections (spec.md ## Anatomy) must exist by exact
  // name — a spec/story drift (a section renamed or dropped in one file but
  // not the other) fails here first.
  test("all three locked StorySections are present", { tag: "@browser-matrix" }, async ({ page }) => {
    await page.goto(STORY)
    for (const section of ["Labelled row", "States & Content", "Content"]) {
      await expect(page.getByText(section, { exact: true })).toBeVisible()
    }
  })
})
