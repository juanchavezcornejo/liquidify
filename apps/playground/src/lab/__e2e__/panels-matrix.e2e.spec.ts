/**
 * Panels-only fidelity captures (LQ-513, Apple-layout edition).
 *
 * Drives the `Lab/Panels` story — now an iPhone-screen frame with the six Apple
 * panel variants (Regular/Interactive/Clear ± Tint) — across every Lab
 * background × platform × colour scheme × the L4 WebGL toggle, in BOTH Playwright
 * projects (`visual` Chromium, `visual-webkit` Safari). The capture is the
 * `[data-panels-matrix]` frame element itself, so the baseline frames exactly the
 * phone screen and is directly comparable to the real iOS captures in
 * `__screenshots__/`. The grading loop reads these and scores each fidelity
 * dimension; a dimension's score is the worst across backgrounds.
 *
 * Tagged `@visual` + `@safari`: the L4 path is the cross-browser refraction
 * contract, so Safari carries its own accepted pixels. Reduced-motion is forced
 * and the light pose is scripted, so captures are deterministic.
 *
 * Baselines: `…/panels-matrix.e2e.spec.ts/<projectName>/panels/<cell>.png`.
 */
import { expect, test } from "@playwright/test"

const STORY_ID = "lab-panels--default"

type Platform = "ios" | "ipados" | "macos"
type Scheme = "light" | "dark"
type Background = "none" | "checker" | "stripes" | "diagonal" | "photo" | "gradient" | "text"

interface Cell {
  readonly background: Background
  readonly platform: Platform
  readonly scheme: Scheme
  readonly l4: boolean
}

// Every background is graded each iteration (the rubric scores the worst across
// backdrops). Platform sweep is macOS (subtlest) + iOS (most vivid); both
// schemes; the L4 toggle contrasts the WebGL refraction path against the pure
// L1–L3 CSS stack.
const BACKGROUNDS: readonly Background[] = ["none", "checker", "stripes", "diagonal", "photo", "gradient", "text"]
const PLATFORMS: readonly Platform[] = ["macos", "ios"]
const SCHEMES: readonly Scheme[] = ["light", "dark"]

const CELLS: readonly Cell[] = PLATFORMS.flatMap((platform) =>
  SCHEMES.flatMap((scheme) =>
    BACKGROUNDS.flatMap((background) => [
      { background, platform, scheme, l4: false },
      { background, platform, scheme, l4: true },
    ]),
  ),
)

const storyUrl = (cell: Cell): string => {
  // The page reads everything from plain query params (the `args` URL param is
  // ignored by this build) — platform, scheme, background, the L4 toggle, and a
  // frozen light pose that keeps the motion dims (9/10) screenshot-stable. The
  // page stamps `<html data-platform>` and its own `color-scheme` itself, so no
  // toolbar globals are needed.
  const params = `platform=${cell.platform}&scheme=${cell.scheme}&bg=${cell.background}&l4=${cell.l4 ? "1" : "0"}&lightx=0.4&lighty=-0.3`
  return `/iframe.html?id=${STORY_ID}&viewMode=story&${params}`
}

test.describe("Glass engine · panels matrix fidelity", () => {
  for (const cell of CELLS) {
    const name = `panels/${cell.platform}-${cell.scheme}-${cell.background}-l4${cell.l4 ? "on" : "off"}.png`
    test(`panels ${name}`, { tag: ["@visual", "@safari"] }, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" })
      await page.setViewportSize({ width: 430, height: 900 })
      await page.goto(storyUrl(cell))

      const frame = page.locator("[data-panels-matrix]").first()
      await frame.waitFor()
      // Engine resolved when at least one pane carries lq-glass.
      await page.locator(".lq-glass").first().waitFor()
      await expect(frame).toHaveAttribute("data-l4", cell.l4 ? "on" : "off")
      await expect(frame).toHaveAttribute("data-scheme", cell.scheme)
      if (cell.l4) {
        // The canvas stamps data-l4-ready after its first drawArrays, so a
        // capture never races a blank canvas. If WebGL is unavailable the canvas
        // never stamps and the L1–L3 fallback shows — still a valid capture.
        await page
          .locator("[data-l4-canvas][data-l4-ready='true']")
          .first()
          .waitFor({ timeout: 5000 })
          .catch(() => undefined)
      }

      // Capture the phone-screen frame element so the baseline matches the refs.
      await expect(frame).toHaveScreenshot(name, { maxDiffPixelRatio: 0.01 })
    })
  }
})
