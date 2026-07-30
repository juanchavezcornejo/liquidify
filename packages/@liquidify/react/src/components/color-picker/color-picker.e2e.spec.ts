/**
 * ColorPicker e2e + a11y + screenshot matrix — LQ-725.
 *
 * Drives the rendered Storybook surface (chrome-free /iframe.html) in real
 * Chromium: the resting well, an axe accessibility scan (HIG-warn policy,
 * ADR-0005), and the acceptance-criterion-3 screenshot baseline — the default
 * labelled well captured across the 5 viewport widths declared in spec.md
 * `## Platforms`.
 *
 * Activation is deliberately NOT exercised here. Since the 2026-07-30 design
 * (`docs/superpowers/specs/2026-07-30-color-picker-native-input-design.md`) the
 * activated surface is the platform's own colour picker, which is browser/OS
 * chrome outside the page — Playwright cannot open, read, or dismiss it. That
 * coverage loss is inherent to delegating to the platform, not an omission:
 * what remains testable is that the control is a real `<input type="color">`
 * wired to the value, which the unit suite and the value-reflection test below
 * both assert.
 *
 * Mutation-Probe coverage: the "reflects the value onto the native control"
 * assertion reads the input's `value` — dropping the `value` binding from the
 * input leaves it at the platform default and the test goes red.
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
  test("renders a native colour input as the control", { tag: "@browser-matrix" }, async ({ page }) => {
    await page.goto(STORY)
    const input = page.getByLabel("Stroke")
    await expect(input).toHaveAttribute("type", "color")
    // The picker surface is the OS's — the component advertises no popup.
    await expect(input).not.toHaveAttribute("aria-haspopup", /.*/)
    await expect(page.getByRole("dialog")).toHaveCount(0)
  })

  test("reflects the value onto the native control", { tag: "@browser-matrix" }, async ({ page }) => {
    await page.goto(STORY)
    // `supportsOpacity` sets the native `alpha` attribute, which takes the
    // control out of its plain-hex serialisation mode: reading `value` yields a
    // CSS colour function (`color(srgb 1 0.176 0.333)`) even for a value written
    // in as hex — see normaliseColour's contract note in color-picker.tsx. The
    // COMPONENT's canonical hex is what the well publishes, so assert both: the
    // control carries the colour, the component carries the documented form.
    await expect(page.getByLabel("Stroke")).toHaveValue(/^(#ff2d55|color\(srgb 1 0\.17\d* 0\.33\d*\))$/i)
    const well = page.locator(".lq-color-picker-well").filter({ has: page.getByLabel("Stroke") })
    await expect(well).toHaveAttribute("data-value", "#ff2d55")
  })

  test("the label focuses the control (native <label for> pairing)", { tag: "@browser-matrix" }, async ({ page }) => {
    await page.goto(STORY)
    await page.getByText("Stroke", { exact: true }).click()
    await expect(page.getByLabel("Stroke")).toBeFocused()
  })

  test("disabled: the control is natively disabled", { tag: "@browser-matrix" }, async ({ page }) => {
    await page.goto(STORY)
    await expect(page.getByLabel("Disabled")).toBeDisabled()
  })

  test("axe: no blocking accessibility violations (HIG-warn policy)", { tag: "@browser-matrix" }, async ({ page }) => {
    await page.goto(STORY)
    const blocking = await runAxeWithHigPolicy(page, ".lq-color-picker")
    expect(blocking).toEqual([])
  })

  test("forced-colors: focus ring survives as a system outline (WCAG 2.4.7)", { tag: "@browser-matrix" }, async ({
    page,
  }) => {
    await page.goto(STORY)
    // The ring is drawn on the ancestor well that hosts the transparent input
    // (the input itself has no pill geometry), so the ring host is the well.
    await expectForcedColorsFocusRing(page, page.getByLabel("Stroke"), ".lq-color-picker-well")
  })

  // Acceptance criterion 3: the default labelled well, at rest, light + dark,
  // captured on Chromium across the five viewport widths as full-viewport
  // screenshots (maxDiffPixelRatio ≤ 0.005).
  for (const vp of VIEWPORTS) {
    test(`screenshot baseline — light (${vp.name})`, { tag: "@visual" }, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" })
      await page.setViewportSize({ width: vp.width, height: vp.height })
      await page.goto(STORY)
      await page.getByLabel("Stroke").first().waitFor()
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
      await page.getByLabel("Stroke").first().waitFor()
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
    await page.keyboard.press("Tab") // keyboard modality → :focus-visible ring shows
    await page.getByLabel("Stroke").focus()
    await expect(page).toHaveScreenshot("color-picker-focused-md.png", { maxDiffPixelRatio: 0.005, maxDiffPixels: 100 })
  })

  test("screenshot baseline (disabled)", { tag: "@visual" }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.setViewportSize({ width: 768, height: 600 })
    await page.goto(STORY)
    await expect(page.getByLabel("Disabled")).toBeDisabled()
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
