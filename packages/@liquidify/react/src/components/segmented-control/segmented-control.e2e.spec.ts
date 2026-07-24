/**
 * SegmentedControl e2e + a11y + screenshot matrix — LQ-712.
 *
 * Drives the rendered Storybook surface (chrome-free /iframe.html) in real
 * Chromium: keyboard arrow navigation (move + select), pointer tap-select, an
 * axe accessibility scan with the HIG-warn policy (ADR-0005 downgrades
 * color-contrast on the neutral pairings to a warning), and screenshot baselines
 * across the platform × viewport matrix declared in spec.md ## Platforms.
 * Baselines land under tests/__screenshots__/ (playwright.config
 * snapshotPathTemplate).
 *
 * Mutation-Probe coverage: an arrow-navigation assertion that reads aria-checked
 * before and after pressing ArrowRight — dropping the keyboard `commit` leaves
 * the selection unchanged and the test goes red.
 *
 * Browser matrix (audit §6.9/§9): every behavioral test below carries
 * `@safari` + `@firefox` so it also runs under the `visual-webkit` /
 * `visual-firefox` Playwright projects (playwright.config `grep`), in
 * addition to the ungrepped `visual` (Chromium) project which always runs
 * everything. The geometry test is exempted (WAAPI spring-settle timing is
 * an engine-specific variable, not part of the cross-engine behavior
 * contract). The Chromium `@visual` screenshot matrix is untouched — one
 * representative rest-state case is duplicated per non-Chromium engine so
 * each gets its own reviewed baseline under its own `{projectName}`
 * directory (tests/__screenshots__/.../visual-webkit/, .../visual-firefox/).
 * WebKit/Firefox glass renders without the SVG-filter-in-backdrop by design
 * (LQ-70B grandfather) — the two committed baselines here are a first
 * capture pending human pixel review, not yet a pre-push gate
 * (visual_regression.py GATE_PROJECTS stays chromium-only).
 */
import { expect, type Locator, test } from "@playwright/test"
import { runAxeWithHigPolicy } from "../../test-utils/axe"
import { expectForcedColorsFocusRing } from "../../test-utils/forced-colors"

const STORY = "/iframe.html?id=controls-segmentedcontrol--default&viewMode=story"

// Runs the behavioral matrix under WebKit + Firefox in addition to the
// ungrepped Chromium `visual` project (playwright.config projects[].grep).
const CROSS_ENGINE = ["@safari", "@firefox"]

// Equal indicator↔track padding (ADR-0026): the resting pill's gap to the track
// is the one --lq-segmented-control-pad on BOTH axes. On an END segment the OUTER-edge
// gap equals the top/bottom gap. Compared within a subpixel tolerance.
const PAD_TOLERANCE = 1.5

interface Box {
  x: number
  y: number
  width: number
  height: number
}

async function box(locator: Locator): Promise<Box> {
  const b = await locator.boundingBox()
  if (b === null) throw new Error("element has no bounding box")
  return b
}

// The indicator glides + blooms into the magnifier (a WAAPI animation, not a CSS
// transition reduced-motion cancels), so poll until the box has been at rest for
// several consecutive frames before measuring the gaps — a single near-stationary
// frame at a spring inflection is not "settled".
async function restingBox(locator: Locator): Promise<Box> {
  let prev = await box(locator)
  let stable = 0
  for (let i = 0; i < 60; i++) {
    await locator.page().waitForTimeout(50)
    const next = await box(locator)
    const moved =
      Math.abs(next.x - prev.x) +
      Math.abs(next.y - prev.y) +
      Math.abs(next.width - prev.width) +
      Math.abs(next.height - prev.height)
    stable = moved < 0.25 ? stable + 1 : 0
    prev = next
    if (stable >= 4) return next
  }
  return prev
}

const topGap = (track: Box, moving: Box) => moving.y - track.y
const bottomGap = (track: Box, moving: Box) => track.y + track.height - (moving.y + moving.height)
const leftGap = (track: Box, moving: Box) => moving.x - track.x

const VIEWPORTS = [
  { name: "sm", width: 640, height: 480 },
  { name: "md", width: 768, height: 600 },
  { name: "lg", width: 1024, height: 700 },
  { name: "xl", width: 1280, height: 800 },
  { name: "2xl", width: 1536, height: 900 },
] as const

test.describe("SegmentedControl", () => {
  test("moves and selects with the arrow keys (WAI-ARIA radiogroup pattern)", { tag: CROSS_ENGINE }, async ({
    page,
  }) => {
    await page.goto(STORY)
    const group = page.getByRole("radiogroup", { name: "3 segments" })
    const week = group.getByRole("radio", { name: "Week" })
    const month = group.getByRole("radio", { name: "Month" })
    await week.focus()
    await expect(week).toHaveAttribute("aria-checked", "true")
    await page.keyboard.press("ArrowRight")
    await expect(month).toHaveAttribute("aria-checked", "true")
    await page.keyboard.press("ArrowLeft")
    await expect(week).toHaveAttribute("aria-checked", "true")
  })

  test("Home and End jump to the bounds", { tag: CROSS_ENGINE }, async ({ page }) => {
    await page.goto(STORY)
    const group = page.getByRole("radiogroup", { name: "3 segments" })
    await group.getByRole("radio", { name: "Week" }).focus()
    await page.keyboard.press("End")
    await expect(group.getByRole("radio", { name: "Month" })).toHaveAttribute("aria-checked", "true")
    await page.keyboard.press("Home")
    await expect(group.getByRole("radio", { name: "Day" })).toHaveAttribute("aria-checked", "true")
  })

  test("a pointer tap selects the segment", { tag: CROSS_ENGINE }, async ({ page }) => {
    await page.goto(STORY)
    const group = page.getByRole("radiogroup", { name: "3 segments" })
    const month = group.getByRole("radio", { name: "Month" })
    // The radio <input> is visually hidden behind its <label>, which carries the
    // glass styling and intercepts pointer events; a real tap lands on the label
    // (the radiogroup's pointerdown handler resolves the segment under the x).
    await group.getByText("Month", { exact: true }).click()
    await expect(month).toHaveAttribute("aria-checked", "true")
  })

  test("axe: no blocking accessibility violations (HIG-warn policy)", { tag: CROSS_ENGINE }, async ({ page }) => {
    await page.goto(STORY)
    const blocking = await runAxeWithHigPolicy(page, ".lq-segmented-control")
    expect(blocking).toEqual([])
  })

  test("forced-colors: focus ring survives as a system outline (WCAG 2.4.7)", { tag: CROSS_ENGINE }, async ({
    page,
  }) => {
    await page.goto(STORY)
    // Scope to one radiogroup — the showcase renders "Week" in several.
    const group = page.getByRole("radiogroup", { name: "3 segments" })
    await expectForcedColorsFocusRing(page, group.getByRole("radio", { name: "Week" }), ".lq-segmented-control-label")
  })

  // ADR-0026 — the indicator↔track gap is the one --lq-segmented-control-pad on BOTH
  // axes. The track is the radiogroup root (it carries the rail pill); the
  // moving element is .lq-segmented-control-indicator. Top == bottom at every selection;
  // and on an END segment the OUTER-edge gap == the top gap, before AND after a
  // selection change.
  test("indicator inset is symmetric and equal on an end segment", { tag: "@geometry" }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.goto(STORY)
    const group = page.getByRole("radiogroup", { name: "3 segments" })
    const indicator = group.locator(".lq-segmented-control-indicator")

    // Initial render: "Week" (the MIDDLE segment) is selected. The vertical gap
    // must already be symmetric.
    const track0 = await box(group)
    const ind0 = await restingBox(indicator)
    expect(Math.abs(topGap(track0, ind0) - bottomGap(track0, ind0))).toBeLessThanOrEqual(PAD_TOLERANCE)

    // State change: Home selects "Day" (the LEFT END segment) ⇒ the indicator's
    // outer (left) edge gap must equal the top/bottom gap.
    await group.getByRole("radio", { name: "Week" }).focus()
    await page.keyboard.press("Home")
    await expect(group.getByRole("radio", { name: "Day" })).toHaveAttribute("aria-checked", "true")
    const track1 = await box(group)
    const ind1 = await restingBox(indicator)
    const top1 = topGap(track1, ind1)
    expect(Math.abs(top1 - bottomGap(track1, ind1))).toBeLessThanOrEqual(PAD_TOLERANCE)
    expect(Math.abs(leftGap(track1, ind1) - top1)).toBeLessThanOrEqual(PAD_TOLERANCE)
  })

  for (const vp of VIEWPORTS) {
    test(`screenshot baseline (${vp.name})`, { tag: "@visual" }, async ({ page }) => {
      // Full-viewport capture (not the element box) is the only way the matrix
      // produces 5 visually distinct baselines. Reduced motion removes the lens
      // glide timing as a snapshot variable.
      await page.emulateMedia({ reducedMotion: "reduce" })
      await page.setViewportSize({ width: vp.width, height: vp.height })
      await page.goto(STORY)
      await page.getByRole("radiogroup", { name: "3 segments" }).first().waitFor()
      await expect(page).toHaveScreenshot(`segmented-control-default-${vp.name}.png`, {
        maxDiffPixelRatio: 0.005,
        maxDiffPixels: 100,
      })
    })
  }

  // Representative per-engine visual states (audit §6.9 tiered fix): one
  // rest-state capture each for WebKit and Firefox, at the `md` viewport
  // used across the suite's non-matrix screenshot tests. Baselines are
  // per-`{projectName}` (playwright.config snapshotPathTemplate) so these
  // never collide with the Chromium `visual` PNGs above.
  test("screenshot baseline, webkit", { tag: ["@visual", "@safari"] }, async ({ page }, testInfo) => {
    // The `visual` (Chromium) project has no grep — it runs every test,
    // including this one. Skip there: this baseline is keyed to WebKit's
    // render and only makes sense under `visual-webkit`.
    test.skip(testInfo.project.name !== "visual-webkit", "WebKit-only baseline")
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.setViewportSize({ width: 768, height: 600 })
    await page.goto(STORY)
    await page.getByRole("radiogroup", { name: "3 segments" }).first().waitFor()
    await expect(page).toHaveScreenshot("segmented-control-default-webkit-md.png", {
      maxDiffPixelRatio: 0.005,
      maxDiffPixels: 50,
    })
  })

  test("screenshot baseline, firefox", { tag: ["@visual", "@firefox"] }, async ({ page }, testInfo) => {
    // Same rationale as the WebKit case above, mirrored for `visual-firefox`.
    test.skip(testInfo.project.name !== "visual-firefox", "Firefox-only baseline")
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.setViewportSize({ width: 768, height: 600 })
    await page.goto(STORY)
    await page.getByRole("radiogroup", { name: "3 segments" }).first().waitFor()
    await expect(page).toHaveScreenshot("segmented-control-default-firefox-md.png", {
      maxDiffPixelRatio: 0.005,
      maxDiffPixels: 50,
    })
  })
})
