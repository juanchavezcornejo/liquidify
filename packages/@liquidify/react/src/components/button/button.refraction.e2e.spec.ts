/**
 * Button — Refraction Lab screenshot + a11y matrix (LQ-424).
 *
 * Drives the headless Storybook surface at the Lab story
 * (`/iframe.html?id=lab-refractionlab--default`) with the `globals`
 * query parameter switching the Lab background, motion, and layout.
 *
 * The matrix per viewport:
 *   1. labBackground=checker, labLayout=split, labMotion=static
 *      → button-refraction-checker-VP.png
 *   2. labBackground=stripes, labLayout=solo, labMotion=static
 *      → button-refraction-stripes-VP.png
 *
 * (`VP` is the viewport key — sm | md | lg | xl | 2xl.)
 *
 * `prefers-reduced-motion: reduce` is forced so the WAAPI hover pulse
 * never races a baseline. Lab motion is held to `static` so the
 * deterministic-background acceptance criterion is satisfied across
 * back-to-back runs. axe is run once at the default lab viewport with
 * the HIG-warn policy (ADR-0005).
 */
import { expect, test } from "@playwright/test"
import { runAxeWithHigPolicy } from "../../test-utils/axe"

const VIEWPORTS = [
  { name: "sm", width: 640, height: 480 },
  { name: "md", width: 768, height: 600 },
  { name: "lg", width: 1024, height: 700 },
  { name: "xl", width: 1280, height: 800 },
  { name: "2xl", width: 1536, height: 900 },
] as const

const STORY_ID = "lab-refractionlab--default"

const storyUrl = (globals: Record<string, string>): string => {
  const globalsParam = Object.entries(globals)
    .map(([k, v]) => `${k}:${v}`)
    .join(";")
  return `/iframe.html?id=${STORY_ID}&viewMode=story&globals=${encodeURIComponent(globalsParam)}`
}

test.describe("Button · Refraction Lab", () => {
  test("axe: lab story has no blocking violations (HIG-warn policy)", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.goto(storyUrl({ labBackground: "checker", labMotion: "static", labLayout: "solo" }))
    await page.getByRole("button").first().waitFor()
    const blocking = await runAxeWithHigPolicy(page, "button")
    expect(blocking).toEqual([])
  })

  for (const vp of VIEWPORTS) {
    test(`screenshot baseline · checker · split (${vp.name})`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" })
      await page.setViewportSize({ width: vp.width, height: vp.height })
      await page.goto(storyUrl({ labBackground: "checker", labMotion: "static", labLayout: "split" }))
      // Both panes mount; wait for at least one button before capture so
      // layout has settled. The matrix renders 25 buttons per pane, so
      // a `.first()` wait is sufficient.
      await page.getByRole("button").first().waitFor()
      await expect(page).toHaveScreenshot(`button-refraction-checker-${vp.name}.png`, {
        maxDiffPixelRatio: 0.005,
      })
    })

    test(`screenshot baseline · stripes · solo (${vp.name})`, async ({ page }) => {
      // Stripes baseline is the LQ-426 chromatic regression net — clean
      // CMY+RGB bars under glass pre-LQ-426, fringed bars post.
      await page.emulateMedia({ reducedMotion: "reduce" })
      await page.setViewportSize({ width: vp.width, height: vp.height })
      await page.goto(storyUrl({ labBackground: "stripes", labMotion: "static", labLayout: "solo" }))
      await page.getByRole("button").first().waitFor()
      await expect(page).toHaveScreenshot(`button-refraction-stripes-${vp.name}.png`, {
        maxDiffPixelRatio: 0.005,
      })
    })
  }
})
