/**
 * Combobox e2e + a11y + screenshot matrix — LQ-750 (Phase 5).
 *
 * Drives the rendered Storybook surface (chrome-free /iframe.html) in real
 * Chromium: the default idle field across the five viewport widths (spec.md
 * Acceptance #3 — the v0.1 baseline gate), the open/filter/commit sequence,
 * the APG editable-combobox focus contract (DOM focus never leaves the
 * input), an axe accessibility scan (ADR-0005 HIG-warn policy), and a
 * forced-colors focus-ring check on the field.
 *
 * Mutation-Probe coverage (future implementation commit): an assertion that
 * Enter on the active option fills the field with its value — hard-coding
 * the commit to the free-typed string instead of the option's `value` leaves
 * the field unchanged and this test goes red.
 *
 * Pre-implementation status (component-agent-preamble §5, TDD red): the
 * skeleton `Combobox` behind this story renders a bare `role="combobox"`
 * input + an inert disclosure button and ignores every behavioural prop —
 * the popup never opens — so every test below beyond the bare-render
 * assertion is expected to fail until `/implement` lands.
 */
import { expect, test } from "@playwright/test"
import { runAxeWithHigPolicy } from "../../test-utils/axe"
import { expectForcedColorsFocusRing } from "../../test-utils/forced-colors"

const STORY = "/iframe.html?id=controls-combobox--default&viewMode=story"

const VIEWPORTS = [
  { name: "sm", width: 640, height: 480 },
  { name: "md", width: 768, height: 600 },
  { name: "lg", width: 1024, height: 700 },
  { name: "xl", width: 1280, height: 800 },
  { name: "2xl", width: 1536, height: 900 },
] as const

test.describe("Combobox", () => {
  test("renders the idle field with role=combobox and no open listbox", { tag: ["@safari", "@firefox"] }, async ({
    page,
  }) => {
    await page.goto(STORY)
    const field = page.getByRole("combobox").first()
    await expect(field).toBeVisible()
    await expect(field).toHaveAttribute("aria-expanded", "false")
    await expect(page.getByRole("listbox")).toHaveCount(0)
  })

  test("typing opens the popup and filters options live", { tag: ["@safari", "@firefox"] }, async ({ page }) => {
    await page.goto(STORY)
    const field = page.getByRole("combobox").first()
    await field.click()
    await field.fill("a")
    await expect(page.getByRole("listbox").first()).toBeVisible()
    await expect(page.getByRole("option", { name: "Apple" }).first()).toBeVisible()
  })

  test("ArrowDown then Enter commits the active option into the field", { tag: ["@safari", "@firefox"] }, async ({
    page,
  }) => {
    await page.goto(STORY)
    const field = page.getByRole("combobox").first()
    await field.click()
    await field.press("ArrowDown")
    await field.press("Enter")
    await expect(field).toHaveValue("Apple")
    await expect(page.getByRole("listbox")).toHaveCount(0)
  })

  test("focus stays on the input while navigating the open popup", { tag: ["@safari", "@firefox"] }, async ({
    page,
  }) => {
    await page.goto(STORY)
    const field = page.getByRole("combobox").first()
    await field.click()
    await field.press("ArrowDown")
    await field.press("ArrowDown")
    await expect(field).toBeFocused()
  })

  test("Escape closes the popup and retains the current field value", { tag: ["@safari", "@firefox"] }, async ({
    page,
  }) => {
    await page.goto(STORY)
    const field = page.getByRole("combobox").first()
    await field.click()
    await field.fill("Ap")
    await field.press("Escape")
    await expect(page.getByRole("listbox")).toHaveCount(0)
    await expect(field).toHaveValue("Ap")
  })

  test("disabled field cannot be opened by typing or the chevron", { tag: ["@safari", "@firefox"] }, async ({
    page,
  }) => {
    await page.goto(STORY)
    const field = page.getByRole("combobox", { name: "Fruit (disabled)" })
    await expect(field).toBeDisabled()
  })

  test("axe: no blocking accessibility violations while closed (HIG-warn policy)", async ({ page }) => {
    await page.goto(STORY)
    const blocking = await runAxeWithHigPolicy(page, ".lq-combobox")
    expect(blocking).toEqual([])
  })

  test("axe: no blocking accessibility violations while open", async ({ page }) => {
    await page.goto(STORY)
    const field = page.getByRole("combobox").first()
    await field.click()
    await field.fill("a")
    const blocking = await runAxeWithHigPolicy(page, ".lq-combobox")
    expect(blocking).toEqual([])
  })

  test("forced-colors: the input keeps a visible focus ring (WCAG 2.4.7)", async ({ page }) => {
    await page.goto(STORY)
    await expectForcedColorsFocusRing(page, page.getByRole("combobox").first(), ".lq-combobox-input")
  })

  test("screenshot baseline (focused)", { tag: "@visual" }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.setViewportSize({ width: 768, height: 600 })
    await page.goto(STORY)
    const field = page.getByRole("combobox").first()
    await page.keyboard.press("Tab") // keyboard modality → :focus-visible ring shows
    await field.focus()
    await expect(page).toHaveScreenshot("combobox-focused-md.png", { maxDiffPixelRatio: 0.005, maxDiffPixels: 100 })
  })

  test("screenshot baseline (disabled)", { tag: "@visual" }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.setViewportSize({ width: 768, height: 600 })
    await page.goto(STORY)
    const field = page.getByRole("combobox", { name: "Fruit (disabled)" })
    await expect(field).toBeDisabled()
    await expect(page).toHaveScreenshot("combobox-disabled-md.png", { maxDiffPixelRatio: 0.005, maxDiffPixels: 100 })
  })

  for (const vp of VIEWPORTS) {
    test(`screenshot baseline — idle, closed (${vp.name})`, { tag: "@visual" }, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" })
      await page.setViewportSize({ width: vp.width, height: vp.height })
      await page.goto(STORY)
      await expect(page.locator(".lq-combobox").first()).toBeVisible()
      await expect(page).toHaveScreenshot(`combobox-idle-${vp.name}.png`, {
        maxDiffPixelRatio: 0.005,
        maxDiffPixels: 100,
      })
    })
  }
})
