/**
 * Picker `variant="radioGroup"` e2e + a11y + screenshot matrix — LQ-753.
 *
 * The radioGroup examples live in the Picker Default story's "Roles" block —
 * there is no isolated variant page. Every selector below scopes to the group
 * NAMED "Priority": the plain three-item group (`defaultValue="low"`, no
 * disabled rows); the disabled-row and disabled-group groups that follow it are
 * out of this matrix's scope. Scoping by name rather than by "the first
 * `role="radiogroup"` on the page" is load-bearing — the "Segmented" block sits
 * ABOVE "Roles" and a segmented Picker is a `role="radiogroup"` too, so an
 * ordinal locator silently retargets the segmented control.
 *
 * iOS checkmark-row idiom (orchestrator resolution, 2026-07-16,
 * iOS-faithful-first per ADR-0014/ADR-0027 — spec.md ## Anatomy /
 * ## Platforms): trailing checkmark glyph + hairline row dividers, NOT the
 * macOS leading radio-dot idiom. No glass, no `useLiquidLens` — this is the
 * one Picker variant with no moving element (spec acceptance criterion 8).
 *
 * Browser matrix (audit §6.9/§9): every behavioral test below carries
 * `@safari` + `@firefox` so it also runs under the `visual-webkit` /
 * `visual-firefox` Playwright projects (playwright.config `grep`), in
 * addition to the ungrepped `visual` (Chromium) project which always runs
 * everything.
 *
 * Mutation-Probe coverage (future implementation commit): an arrow-key
 * selection assertion that reads `aria-checked` before and after `ArrowDown`
 * — removing the keyboard select-on-move handler leaves `aria-checked`
 * unchanged and the test goes red.
 */
import { expect, test } from "@playwright/test"
import { runAxeWithHigPolicy } from "../../test-utils/axe"
import { expectForcedColorsFocusRing } from "../../test-utils/forced-colors"

const STORY = "/iframe.html?id=controls-picker--default&viewMode=story"

// Runs the behavioral matrix under WebKit + Firefox in addition to the
// ungrepped Chromium `visual` project (playwright.config projects[].grep).
const CROSS_ENGINE = ["@safari", "@firefox"]

const VIEWPORTS = [
  { name: "sm", width: 640, height: 480 },
  { name: "md", width: 768, height: 600 },
  { name: "lg", width: 1024, height: 700 },
  { name: "xl", width: 1280, height: 800 },
  { name: "2xl", width: 1536, height: 900 },
] as const

test.describe("Picker — radioGroup variant", () => {
  test("renders a role='radiogroup' root of native radio rows", { tag: CROSS_ENGINE }, async ({ page }) => {
    await page.goto(STORY)
    const group = page.getByRole("radiogroup", { name: "Priority", exact: true })
    await expect(group).toBeVisible()
    await expect(group).toHaveAttribute("data-variant", "radioGroup")
    const radios = group.getByRole("radio")
    await expect(radios).toHaveCount(3)
  })

  test("clicking a row selects it and moves the checkmark", { tag: CROSS_ENGINE }, async ({ page }) => {
    await page.goto(STORY)
    const group = page.getByRole("radiogroup", { name: "Priority", exact: true })
    const first = group.getByRole("radio").first()
    const third = group.getByRole("radio").last()
    await expect(first).toHaveAttribute("aria-checked", "true")
    await third.click()
    await expect(third).toHaveAttribute("aria-checked", "true")
    await expect(first).toHaveAttribute("aria-checked", "false")
  })

  test("ArrowDown moves the checked row to the next enabled item", { tag: CROSS_ENGINE }, async ({ page }) => {
    await page.goto(STORY)
    const group = page.getByRole("radiogroup", { name: "Priority", exact: true })
    const radios = group.getByRole("radio")
    const first = radios.first()
    const second = radios.nth(1)
    await first.focus()
    await expect(first).toHaveAttribute("aria-checked", "true")
    await page.keyboard.press("ArrowDown")
    await expect(second).toHaveAttribute("aria-checked", "true")
    await expect(second).toBeFocused()
  })

  test("no wrap: ArrowUp on the first row leaves the selection unchanged", { tag: CROSS_ENGINE }, async ({ page }) => {
    await page.goto(STORY)
    const group = page.getByRole("radiogroup", { name: "Priority", exact: true })
    const first = group.getByRole("radio").first()
    await first.focus()
    await page.keyboard.press("ArrowUp")
    await expect(first).toHaveAttribute("aria-checked", "true")
    await expect(first).toBeFocused()
  })

  test("never enters a dragging state (no moving glass element)", { tag: CROSS_ENGINE }, async ({ page }) => {
    await page.goto(STORY)
    const group = page.getByRole("radiogroup", { name: "Priority", exact: true })
    await expect(group).toHaveAttribute("data-state", "idle")
    await group.getByRole("radio").last().click()
    await expect(group).toHaveAttribute("data-state", "idle")
  })

  test("declares no glass surface (no data-glass-* attributes on the root)", { tag: CROSS_ENGINE }, async ({
    page,
  }) => {
    await page.goto(STORY)
    const group = page.getByRole("radiogroup", { name: "Priority", exact: true })
    await expect(group).not.toHaveAttribute("data-glass-material")
    await expect(group).not.toHaveAttribute("data-glass-perf")
  })

  test("axe: no blocking accessibility violations (HIG-warn policy)", { tag: CROSS_ENGINE }, async ({ page }) => {
    await page.goto(STORY)
    const blocking = await runAxeWithHigPolicy(page, "[data-variant='radioGroup']")
    expect(blocking).toEqual([])
  })

  test("forced-colors: focus ring survives as a system outline (WCAG 2.4.7)", { tag: CROSS_ENGINE }, async ({
    page,
  }) => {
    await page.goto(STORY)
    const group = page.getByRole("radiogroup", { name: "Priority", exact: true })
    await expectForcedColorsFocusRing(page, group.getByRole("radio").first())
  })

  for (const vp of VIEWPORTS) {
    test(`screenshot baseline — radioGroup rest (${vp.name})`, { tag: "@visual" }, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" })
      await page.setViewportSize({ width: vp.width, height: vp.height })
      await page.goto(STORY)
      // Element-scoped, not full-page: the Default page as a whole is already
      // baselined by picker.e2e.spec, so only the radioGroup itself is new
      // surface here.
      const group = page.getByRole("radiogroup", { name: "Priority", exact: true })
      await group.waitFor()
      await expect(group).toHaveScreenshot(`picker-radio-group-${vp.name}.png`, {
        maxDiffPixelRatio: 0.005,
        maxDiffPixels: 100,
      })
    })
  }
})
