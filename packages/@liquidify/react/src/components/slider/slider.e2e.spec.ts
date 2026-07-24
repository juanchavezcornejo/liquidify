/**
 * Slider e2e + a11y + screenshot matrix — LQ-711.
 *
 * Drives the rendered Storybook surface (chrome-free /iframe.html) in real
 * Chromium: keyboard arrow stepping, pointer jump-to-pointer + drag, an axe
 * accessibility scan with the HIG-warn policy (ADR-0005 downgrades
 * color-contrast on the systemBlue fill to a warning), and screenshot baselines
 * across the platform × viewport matrix declared in spec.md ## Platforms.
 * Baselines land under tests/__screenshots__/ (playwright.config
 * snapshotPathTemplate).
 *
 * Mutation-Probe coverage: an arrow-step assertion that reads aria-valuenow
 * before and after pressing ArrowRight — dropping the keyboard `commit` leaves
 * aria-valuenow unchanged and the test goes red.
 *
 * Browser matrix (audit §6.9/§9): the behavioural + a11y tests below carry
 * `@safari`/`@firefox` tags so `visual-webkit`/`visual-firefox`
 * (playwright.config project `grep`) exercise the same keyboard/pointer/RTL/
 * axe/forced-colors contract as Chromium — WebKit and Firefox implement
 * pointer/keyboard events and ARIA differently enough that behavior can
 * silently diverge. The full 5-viewport screenshot matrix stays
 * Chromium-only (that is the pre-push gate's `GATE_PROJECTS`); one
 * representative per-engine visual state is added per engine instead of
 * regenerating the whole matrix, each landing in its own
 * `{projectName}`-scoped baseline folder.
 */
import { expect, type Locator, test } from "@playwright/test"
import { runAxeWithHigPolicy } from "../../test-utils/axe"
import { expectForcedColorsFocusRing } from "../../test-utils/forced-colors"

const STORY = "/iframe.html?id=controls-slider--default&viewMode=story"

// Equal thumb↔track padding (ADR-0026): the rest end-gap is the same
// --lq-slider-pad as the top/bottom gap. Compared within a subpixel tolerance.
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

// The thumb blooms into the magnifier and springs to a new value (WAAPI
// animations, not CSS transitions reduced-motion cancels), so poll until the box
// has been at rest for several consecutive frames before measuring the gaps — a
// single near-stationary frame at a spring inflection is not "settled".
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
const rightGap = (track: Box, moving: Box) => track.x + track.width - (moving.x + moving.width)

const VIEWPORTS = [
  { name: "sm", width: 640, height: 480 },
  { name: "md", width: 768, height: 600 },
  { name: "lg", width: 1024, height: 700 },
  { name: "xl", width: 1280, height: 800 },
  { name: "2xl", width: 1536, height: 900 },
] as const

test.describe("Slider", () => {
  test("steps the value with the arrow keys (WAI-ARIA slider keyboard pattern)", {
    tag: ["@safari", "@firefox"],
  }, async ({ page }) => {
    await page.goto(STORY)
    const slider = page.getByRole("slider", { name: "Rest" })
    await slider.focus()
    const before = await slider.getAttribute("aria-valuenow")
    await page.keyboard.press("ArrowRight")
    const after = await slider.getAttribute("aria-valuenow")
    expect(Number(after)).toBeGreaterThan(Number(before))
    await page.keyboard.press("ArrowLeft")
    await expect(slider).toHaveAttribute("aria-valuenow", before ?? "0")
  })

  test("Home and End jump to the bounds", { tag: ["@safari", "@firefox"] }, async ({ page }) => {
    await page.goto(STORY)
    const slider = page.getByRole("slider", { name: "Rest" })
    await slider.focus()
    await page.keyboard.press("End")
    await expect(slider).toHaveAttribute("aria-valuenow", "1")
    await page.keyboard.press("Home")
    await expect(slider).toHaveAttribute("aria-valuenow", "0")
  })

  test("a pointer-down jumps the value to the pointer", { tag: ["@safari", "@firefox"] }, async ({ page }) => {
    await page.goto(STORY)
    const slider = page.getByRole("slider", { name: "Mid" })
    const box = await slider.boundingBox()
    if (box === null) throw new Error("slider has no bounding box")
    await page.mouse.click(box.x + box.width * 0.9, box.y + box.height / 2)
    expect(Number(await slider.getAttribute("aria-valuenow"))).toBeGreaterThan(0.7)
  })

  // RTL: the pointer→value axis mirrors, so under dir="rtl" the LEFT edge maps
  // to max (a reading-forward, leftward drag raises the value). Behavioural
  // assertion — paired with the JS-unit RTL test (audit §9: RTL belongs to both
  // unit and the e2e cross-browser matrix).
  test("RTL: pointer maps forward — left edge raises the value toward max", { tag: ["@safari", "@firefox"] }, async ({
    page,
  }) => {
    await page.goto(STORY)
    await page.evaluate(() => document.documentElement.setAttribute("dir", "rtl"))
    const slider = page.getByRole("slider", { name: "Mid" })
    const box = await slider.boundingBox()
    if (box === null) throw new Error("slider has no bounding box")
    // Click near the LEFT physical edge → under RTL that is the max end.
    await page.mouse.click(box.x + box.width * 0.1, box.y + box.height / 2)
    expect(Number(await slider.getAttribute("aria-valuenow"))).toBeGreaterThan(0.7)
    await page.evaluate(() => document.documentElement.removeAttribute("dir"))
  })

  test("axe: no blocking accessibility violations (HIG-warn policy)", { tag: ["@safari", "@firefox"] }, async ({
    page,
  }) => {
    await page.goto(STORY)
    const blocking = await runAxeWithHigPolicy(page, ".lq-slider")
    expect(blocking).toEqual([])
  })

  test("forced-colors: focus ring survives as a system outline (WCAG 2.4.7)", { tag: ["@safari", "@firefox"] }, async ({
    page,
  }) => {
    await page.goto(STORY)
    // The ring paints on the inner `.lq-slider-track` (styles.css:
    // `.lq-slider:focus-visible .lq-slider-track`), not on the focused
    // rectangular root — whose own outline is deliberately suppressed.
    await expectForcedColorsFocusRing(page, page.getByRole("slider", { name: "Rest" }), ".lq-slider-track")
  })

  // The slider thumb is vertically pad-symmetric (top == bottom) but travels
  // EDGE-TO-EDGE, so at the extremes it sits FLUSH with the track end (iOS
  // UISlider): left-gap ≈ 0 at min, right-gap ≈ 0 at max — unlike the toggle /
  // segmented indicator, which is pad-inset on all sides (ADR-0026). The track is
  // .lq-slider-track (the measurement basis); the moving element is .lq-slider-thumb.
  test("thumb is vertically centred and flush at the track extremes", {
    tag: ["@geometry", "@safari", "@firefox"],
  }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.goto(STORY)
    const slider = page.getByRole("slider", { name: "Rest" })
    const track = slider.locator(".lq-slider-track")
    const thumb = slider.locator(".lq-slider-thumb")

    // Drive to the minimum so the thumb is clamped to the LEFT end (Home → 0);
    // no story slider defaults to the min, so establish that state explicitly.
    await slider.focus()
    await page.keyboard.press("Home")
    await expect(slider).toHaveAttribute("aria-valuenow", "0")
    const track0 = await box(track)
    const thumb0 = await restingBox(thumb)
    const top0 = topGap(track0, thumb0)
    expect(Math.abs(top0 - bottomGap(track0, thumb0))).toBeLessThanOrEqual(PAD_TOLERANCE)
    expect(Math.abs(leftGap(track0, thumb0))).toBeLessThanOrEqual(PAD_TOLERANCE)

    // State change: End jumps to value 1 ⇒ the thumb clamps to the RIGHT end.
    await slider.focus()
    await page.keyboard.press("End")
    await expect(slider).toHaveAttribute("aria-valuenow", "1")
    const track1 = await box(track)
    const thumb1 = await restingBox(thumb)
    const top1 = topGap(track1, thumb1)
    expect(Math.abs(top1 - bottomGap(track1, thumb1))).toBeLessThanOrEqual(PAD_TOLERANCE)
    expect(Math.abs(rightGap(track1, thumb1))).toBeLessThanOrEqual(PAD_TOLERANCE)
  })

  for (const vp of VIEWPORTS) {
    test(`screenshot baseline (${vp.name})`, { tag: "@visual" }, async ({ page }) => {
      // Full-viewport capture (not the element box) is the only way the matrix
      // produces 5 visually distinct baselines. Reduced motion removes the lens
      // grow timing as a snapshot variable.
      await page.emulateMedia({ reducedMotion: "reduce" })
      await page.setViewportSize({ width: vp.width, height: vp.height })
      await page.goto(STORY)
      // The Default story is a showcase grid; `.first()` gates on the page
      // having rendered before the full-viewport capture (a substring `name`
      // match can resolve to several sliders).
      await page.getByRole("slider", { name: "Mid" }).first().waitFor()
      await expect(page).toHaveScreenshot(`slider-default-${vp.name}.png`, {
        maxDiffPixelRatio: 0.005,
        maxDiffPixels: 100,
      })
    })
  }

  // Representative per-engine visual states (audit §6.9/§9): one baseline
  // each for WebKit and Firefox, landing in their own
  // `{projectName}`-scoped folder via snapshotPathTemplate — never collides
  // with, and never regenerates, the Chromium `visual` baselines above.
  // Not part of GATE_PROJECTS, so these do not gate pre-push; they exist so
  // the two non-Chromium fidelity floors are spot-checkable.
  test("state baseline (WebKit): mid-value rest state", { tag: ["@visual", "@safari"] }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.setViewportSize({ width: 768, height: 600 })
    await page.goto(STORY)
    await page.getByRole("slider", { name: "Mid" }).first().waitFor()
    await expect(page).toHaveScreenshot("slider-webkit-md.png", {
      maxDiffPixelRatio: 0.005,
      maxDiffPixels: 100,
    })
  })

  test("state baseline (Firefox): mid-value rest state", { tag: ["@visual", "@firefox"] }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.setViewportSize({ width: 768, height: 600 })
    await page.goto(STORY)
    await page.getByRole("slider", { name: "Mid" }).first().waitFor()
    await expect(page).toHaveScreenshot("slider-firefox-md.png", {
      maxDiffPixelRatio: 0.005,
      maxDiffPixels: 100,
    })
  })
})
