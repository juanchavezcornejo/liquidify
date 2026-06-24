/**
 * Toggle e2e + a11y + screenshot matrix — LQ-710.
 *
 * Drives the rendered Storybook surface (chrome-free /iframe.html) in real
 * Chromium: pointer + keyboard flip, drag-to-settle, an axe accessibility scan
 * with the HIG-warn policy (ADR-0005 downgrades color-contrast on the green
 * on-track to a warning), and screenshot baselines across the platform ×
 * viewport matrix declared in spec.md ## Platforms. Baselines land under
 * tests/__screenshots__/ (playwright.config snapshotPathTemplate).
 *
 * Mutation-Probe coverage: a flip assertion that reads aria-checked before and
 * after activation — flipping the toggle's `commit` to a no-op leaves
 * aria-checked unchanged and the test goes red.
 */
import { expect, type Locator, test } from "@playwright/test"
import { runAxeWithHigPolicy } from "../../test-utils/axe"
import { expectForcedColorsFocusRing } from "../../test-utils/forced-colors"

const STORY = "/iframe.html?id=controls-toggle--default&viewMode=story"

// Equal thumb↔track padding (ADR-0026). Subpixel layout makes exact gap equality
// unrealistic, so the symmetric gaps are compared within this device-pixel
// tolerance.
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

// Poll the moving element's box until it has been at rest for several consecutive
// frames (the lens flood/settle is a WAAPI animation, not a CSS transition
// reduced-motion cancels), so the gaps are measured at REST, not mid-bloom — a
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

test.describe("Toggle", () => {
  test("flips on pointer click and toggles aria-checked", async ({ page }) => {
    await page.goto(STORY)
    const sw = page.getByRole("switch", { name: "Off", exact: true })
    await expect(sw).toHaveAttribute("aria-checked", "false")
    await sw.click()
    await expect(sw).toHaveAttribute("aria-checked", "true")
    await sw.click()
    await expect(sw).toHaveAttribute("aria-checked", "false")
  })

  test("flips on Space and Enter (WAI-ARIA switch keyboard pattern)", async ({ page }) => {
    await page.goto(STORY)
    const sw = page.getByRole("switch", { name: "Off", exact: true })
    await sw.focus()
    await page.keyboard.press("Space")
    await expect(sw).toHaveAttribute("aria-checked", "true")
    await page.keyboard.press("Enter")
    await expect(sw).toHaveAttribute("aria-checked", "false")
  })

  test("dragging the thumb past the midpoint settles on", async ({ page }) => {
    await page.goto(STORY)
    const sw = page.getByRole("switch", { name: "Off", exact: true })
    const box = await sw.boundingBox()
    if (box === null) throw new Error("switch has no bounding box")
    await page.mouse.move(box.x + box.width * 0.1, box.y + box.height / 2)
    await page.mouse.down()
    await page.mouse.move(box.x + box.width * 0.9, box.y + box.height / 2, { steps: 6 })
    await page.mouse.up()
    await expect(sw).toHaveAttribute("aria-checked", "true")
  })

  test("axe: no blocking accessibility violations (HIG-warn policy)", async ({ page }) => {
    await page.goto(STORY)
    const blocking = await runAxeWithHigPolicy(page, ".lq-toggle")
    expect(blocking).toEqual([])
  })

  test("forced-colors: focus ring survives as a system outline (WCAG 2.4.7)", async ({ page }) => {
    await page.goto(STORY)
    await expectForcedColorsFocusRing(page, page.getByRole("switch", { name: "Off", exact: true }))
  })

  // ADR-0026 — the thumb↔track gap is the one --lq-toggle-pad on BOTH axes, so
  // top == bottom and the resting END-gap == the top gap, before AND after the
  // flip. The track is the switch box itself (it carries the pill); the moving
  // element is .lq-toggle-thumb.
  test("thumb inset is symmetric at rest and after a flip", { tag: "@geometry" }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.goto(STORY)
    // `exact` so "Off" does not also match the "Disabled off" switch.
    const sw = page.getByRole("switch", { name: "Off", exact: true })
    const thumb = sw.locator(".lq-toggle-thumb")

    // Initial render: off ⇒ thumb rests at the LEFT end.
    const track0 = await box(sw)
    const thumb0 = await restingBox(thumb)
    const top0 = topGap(track0, thumb0)
    expect(Math.abs(top0 - bottomGap(track0, thumb0))).toBeLessThanOrEqual(PAD_TOLERANCE)
    expect(Math.abs(leftGap(track0, thumb0) - top0)).toBeLessThanOrEqual(PAD_TOLERANCE)

    // State change: flip on ⇒ thumb rests at the RIGHT end.
    await sw.click()
    await expect(sw).toHaveAttribute("aria-checked", "true")
    const track1 = await box(sw)
    const thumb1 = await restingBox(thumb)
    const top1 = topGap(track1, thumb1)
    expect(Math.abs(top1 - bottomGap(track1, thumb1))).toBeLessThanOrEqual(PAD_TOLERANCE)
    expect(Math.abs(rightGap(track1, thumb1) - top1)).toBeLessThanOrEqual(PAD_TOLERANCE)
  })

  for (const vp of VIEWPORTS) {
    test(`screenshot baseline (${vp.name})`, { tag: "@visual" }, async ({ page }) => {
      // Full-viewport capture (not the element box) is the only way the matrix
      // produces 5 visually distinct baselines. Reduced motion removes the lens
      // flood timing as a snapshot variable.
      await page.emulateMedia({ reducedMotion: "reduce" })
      await page.setViewportSize({ width: vp.width, height: vp.height })
      await page.goto(STORY)
      // The Default story is a showcase grid; `name` matches a substring, so
      // "On" hits many switches ("Disabled on", "<tint> on"). `.first()` just
      // gates on the page having rendered before the full-viewport capture.
      await page.getByRole("switch", { name: "On" }).first().waitFor()
      await expect(page).toHaveScreenshot(`toggle-default-${vp.name}.png`, {
        maxDiffPixelRatio: 0.005,
      })
    })
  }
})
