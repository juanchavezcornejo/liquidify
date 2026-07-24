/**
 * Text e2e + a11y + screenshot matrix.
 *
 * Drives the chrome-free Storybook surface (/iframe.html) in real Chromium: an
 * axe accessibility scan with the HIG-warn policy (ADR-0005 downgrades
 * color-contrast on the HIG system tints to a warning) and full-viewport
 * screenshot baselines across the platform × viewport matrix declared in
 * spec.md ## Platforms. Text is non-interactive — no pointer/keyboard/focus
 * tests — so the matrix is the regression floor.
 *
 * Mutation-Probe coverage: the screenshot baselines pin the rendered type ramp;
 * dropping a `data-variant` token mapping shifts the captured sizes and the
 * baseline diff goes red.
 */
import { expect, test } from "@playwright/test"
import { runAxeWithHigPolicy } from "../../test-utils/axe"

const STORY = "/iframe.html?id=presentational-text--default&viewMode=story"

const VIEWPORTS = [
  { name: "sm", width: 640, height: 480 },
  { name: "md", width: 768, height: 600 },
  { name: "lg", width: 1024, height: 700 },
  { name: "xl", width: 1280, height: 800 },
  { name: "2xl", width: 1536, height: 900 },
] as const

test.describe("Text", () => {
  test("axe: no blocking accessibility violations (HIG-warn policy)", { tag: ["@safari", "@firefox"] }, async ({
    page,
  }) => {
    await page.goto(STORY)
    const blocking = await runAxeWithHigPolicy(page, ".lq-text")
    expect(blocking).toEqual([])
  })

  test("caption variant applies the full line-height + letter-spacing trio (audit §6.10)", {
    tag: ["@safari", "@firefox"],
  }, async ({ page }) => {
    // RED against the pre-fix CSS: .lq-text[data-variant="caption"] applied only
    // font-size, so line-height stayed the browser's inherited/initial "normal"
    // instead of resolving --lq-line-height-caption1 (the unitless 1.15
    // multiplier) against the caption1 font-size — a Dynamic-Type fidelity
    // regression invisible to unit tests that assert only data-variant.
    //
    // letter-spacing is not independently assertable via computed style here:
    // --lq-letter-spacing-caption1 is 0rem, and Chromium's getComputedStyle
    // serializes an exactly-zero letter-spacing as "normal" whether or not the
    // declaration is even present — the *correctly* styled footnote variant
    // (same 0rem token, never had this bug) reports "normal" too. line-height
    // is this regression's only browser-observable signal.
    await page.goto(STORY)
    const caption = page.locator('.lq-text[data-variant="caption"]').first()
    await caption.waitFor()

    const metrics = await caption.evaluate((el) => {
      const cs = getComputedStyle(el)
      return { lineHeight: cs.lineHeight, fontSize: cs.fontSize }
    })

    // Must not sit at the CSS-default "normal" …
    expect(metrics.lineHeight).not.toBe("normal")
    // … and must resolve to the token's 1.15 multiplier against the caption1
    // font-size, not merely some non-"normal" value.
    const fontSizePx = Number.parseFloat(metrics.fontSize)
    const lineHeightPx = Number.parseFloat(metrics.lineHeight)
    expect(lineHeightPx / fontSizePx).toBeCloseTo(1.15, 2)
  })

  for (const vp of VIEWPORTS) {
    test(`screenshot baseline (${vp.name})`, { tag: "@visual" }, async ({ page }) => {
      // Full-viewport capture across the five widths is what makes the matrix
      // produce visually distinct baselines.
      await page.emulateMedia({ reducedMotion: "reduce" })
      await page.setViewportSize({ width: vp.width, height: vp.height })
      await page.goto(STORY)
      await page.locator(".lq-text").first().waitFor()
      await expect(page).toHaveScreenshot(`text-default-${vp.name}.png`, {
        maxDiffPixelRatio: 0.005,
        maxDiffPixels: 100,
      })
    })
  }

  // Representative cross-engine visual state (audit §6.9 / P1.9 browser
  // matrix): a single `md` breakpoint capture tagged for both WebKit and
  // Firefox, distinct from the Chromium-only per-viewport baselines above.
  // Runs on `visual` (Chromium, untagged-inclusive), `visual-webkit`, and
  // `visual-firefox`; each project's baseline lives under its own
  // `{projectName}` snapshot subfolder (playwright.config.ts
  // snapshotPathTemplate) so none collide with or overwrite the existing
  // per-viewport Chromium baselines.
  test("screenshot baseline — cross-engine representative (md)", { tag: ["@visual", "@safari", "@firefox"] }, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.setViewportSize({ width: 768, height: 600 })
    await page.goto(STORY)
    await page.locator(".lq-text").first().waitFor()
    await expect(page).toHaveScreenshot(`text-cross-engine-md.png`, {
      maxDiffPixelRatio: 0.005,
      maxDiffPixels: 100,
    })
  })
})
