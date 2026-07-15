/**
 * ShareLink e2e + a11y + screenshot matrix — LQ-721.
 *
 * Drives the rendered Storybook surface (chrome-free /iframe.html) in real
 * Chromium: keyboard focusability, an axe accessibility scan, the forced-colors
 * focus ring, and screenshot baselines across the viewport matrix declared in
 * spec.md ## Platforms. Baselines land under tests/__screenshots__/
 * (playwright.config snapshotPathTemplate).
 *
 * The share invocation itself (`navigator.share`) is unit-tested — it needs a
 * transient user activation + a real OS share sheet, so the e2e tier asserts
 * the surface (render, focus, a11y, visual), not the OS hand-off.
 */
import { expect, test } from "@playwright/test"
import { runAxeWithHigPolicy } from "../../test-utils/axe"
import { expectForcedColorsFocusRing } from "../../test-utils/forced-colors"

const STORY = "/iframe.html?id=controls-sharelink--default&viewMode=story"

const VIEWPORTS = [
  { name: "sm", width: 640, height: 480 },
  { name: "md", width: 768, height: 600 },
  { name: "lg", width: 1024, height: 700 },
  { name: "xl", width: 1280, height: 800 },
  { name: "2xl", width: 1536, height: 900 },
] as const

test.describe("ShareLink", () => {
  test("renders the default share button, focusable via keyboard", async ({ page }) => {
    await page.goto(STORY)
    const button = page.getByRole("button", { name: "Share" }).first()
    await button.focus()
    await expect(button).toBeFocused()
  })

  test("pressed: the button fades toward transparent while held (clear fade)", async ({ page }) => {
    await page.goto(STORY)
    const button = page.getByRole("button", { name: "Share" }).first()
    const restColor = await button.evaluate((el) => getComputedStyle(el).backgroundColor)
    const box = await button.boundingBox()
    if (!box) throw new Error("Share button has no bounding box")
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
    await page.mouse.down()
    const pressedColor = await button.evaluate((el) => getComputedStyle(el).backgroundColor)
    await page.mouse.up()
    expect(pressedColor).not.toBe(restColor)
  })

  test("axe: no blocking accessibility violations (HIG-warn policy)", async ({ page }) => {
    await page.goto(STORY)
    // Per ADR-0005, color-contrast violations on HIG-tokenised surfaces warn
    // but do not block; every other a11y rule still blocks.
    const blocking = await runAxeWithHigPolicy(page, ".lq-button")
    expect(blocking).toEqual([])
  })

  test("forced-colors: focus ring survives as a system outline (WCAG 2.4.7)", async ({ page }) => {
    await page.goto(STORY)
    await expectForcedColorsFocusRing(page, page.getByRole("button", { name: "Share" }).first())
  })

  for (const vp of VIEWPORTS) {
    test(`screenshot baseline (${vp.name})`, { tag: "@visual" }, async ({ page }) => {
      // Capture the full viewport (not the button box) so the matrix produces 5
      // visually distinct baselines. Reduced motion removes hover/press timing
      // as a snapshot variable.
      await page.emulateMedia({ reducedMotion: "reduce" })
      await page.setViewportSize({ width: vp.width, height: vp.height })
      await page.goto(STORY)
      await page.getByRole("button", { name: "Share" }).first().waitFor()
      await expect(page).toHaveScreenshot(`sharelink-default-${vp.name}.png`, {
        maxDiffPixelRatio: 0.005,
        maxDiffPixels: 100,
      })
    })
  }

  // Per-state visual baselines (state_baselines gate) — the disabled twin and
  // the keyboard-focused ring, each an isolated single-control story.
  test("state baseline: disabled", { tag: "@visual" }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.goto("/iframe.html?id=controls-sharelink--disabled&viewMode=story")
    const button = page.getByRole("button", { name: "Share" })
    await button.waitFor()
    await expect(button).toHaveScreenshot("sharelink-disabled.png", { maxDiffPixelRatio: 0.005, maxDiffPixels: 100 })
  })

  test("state baseline: focused", { tag: "@visual" }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.goto("/iframe.html?id=controls-sharelink--enabled&viewMode=story")
    const button = page.getByRole("button", { name: "Share" })
    await button.focus()
    await expect(button).toBeFocused()
    await expect(button).toHaveScreenshot("sharelink-focused.png", { maxDiffPixelRatio: 0.005, maxDiffPixels: 100 })
  })

  // The Translucent section lives below the fold; screenshot its row directly so
  // visual regression covers the tint-across-palette translucent fills.
  test("translucent tint palette (Translucent section)", { tag: "@visual" }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto(STORY)
    const heading = page.getByText("Translucent", { exact: true })
    await heading.scrollIntoViewIfNeeded()
    await expect(heading.locator("..")).toHaveScreenshot("sharelink-translucent.png", {
      maxDiffPixelRatio: 0.005,
      maxDiffPixels: 100,
    })
  })
})
