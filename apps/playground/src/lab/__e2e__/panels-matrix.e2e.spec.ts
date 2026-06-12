/**
 * Panels-only fidelity captures (LQ-513, Apple-layout edition).
 *
 * Drives the `Lab/Panels` story — now an iPhone-screen frame with the six Apple
 * panel variants (Regular/Interactive/Clear ± Tint) — across every Lab
 * background × colour scheme, in BOTH Playwright projects (`visual` Chromium,
 * `visual-webkit` Safari). Single iOS variant (ADR-0016); the engine is the
 * pure CSS/SVG stack (ADR-0011). The capture is the `[data-panels-matrix]`
 * frame element itself, so the baseline frames exactly the phone screen and is
 * directly comparable to the real iOS captures in `__screenshots__/`. The
 * grading loop reads these and scores each fidelity dimension; a dimension's
 * score is the worst across backgrounds.
 *
 * Tagged `@visual` + `@safari`: Safari no-ops the url() lens inside
 * backdrop-filter (frost only, no warp — §24.3), so it carries its own
 * accepted pixels. Reduced-motion is forced and the light pose is scripted, so
 * captures are deterministic.
 *
 * Baselines: `…/panels-matrix.e2e.spec.ts/<projectName>/panels/<cell>.png`.
 */
import { expect, test } from "@playwright/test"

const STORY_ID = "lab-panels--default"

type Scheme = "light" | "dark"
type Background = "none" | "checker" | "stripes" | "diagonal" | "photo" | "gradient" | "text"

interface Cell {
  readonly background: Background
  readonly scheme: Scheme
}

// Every background is graded each iteration (the rubric scores the worst across
// backdrops). Single iOS variant (ADR-0016); both schemes.
const BACKGROUNDS: readonly Background[] = ["none", "checker", "stripes", "diagonal", "photo", "gradient", "text"]
const SCHEMES: readonly Scheme[] = ["light", "dark"]

const CELLS: readonly Cell[] = SCHEMES.flatMap((scheme) => BACKGROUNDS.map((background) => ({ background, scheme })))

const storyUrl = (cell: Cell): string => {
  // The page reads everything from plain query params (the `args` URL param is
  // ignored by this build) — scheme, background, and a frozen light pose that
  // keeps the motion dims (9/10) screenshot-stable. The page sets its own
  // `color-scheme`; there is no platform param (ADR-0016).
  const params = `scheme=${cell.scheme}&bg=${cell.background}&lightx=0.4&lighty=-0.3`
  return `/iframe.html?id=${STORY_ID}&viewMode=story&${params}`
}

test.describe("Glass engine · panels matrix fidelity", () => {
  for (const cell of CELLS) {
    const name = `panels/ios-${cell.scheme}-${cell.background}.png`
    test(`panels ${name}`, { tag: ["@visual", "@safari"] }, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" })
      await page.setViewportSize({ width: 430, height: 900 })
      await page.goto(storyUrl(cell))

      const frame = page.locator("[data-panels-matrix]").first()
      await frame.waitFor()
      // Engine resolved when at least one pane carries lq-glass.
      await page.locator(".lq-glass").first().waitFor()
      await expect(frame).toHaveAttribute("data-scheme", cell.scheme)

      // Capture the phone-screen frame element so the baseline matches the refs.
      await expect(frame).toHaveScreenshot(name, { maxDiffPixelRatio: 0.01 })
    })
  }
})
