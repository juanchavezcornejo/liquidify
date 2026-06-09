/**
 * Live-motion capture (panels-fidelity push, ADR-0008/0009).
 *
 * Unlike `panels-matrix.e2e.spec.ts` — which freezes a scripted `?lightx/lighty`
 * pose — this spec exercises the *real* motion pipeline: `?motion=live` binds the
 * `@liquidify/motion` engine, a Playwright `mouse.move` dispatches a genuine
 * `pointermove`, and the damped spring drives the pane's L4 `uLight`. The capture
 * waits for the pane to report `data-light-settled='true'` at the moved target, so
 * the screenshot is taken once the highlight has *landed* — deterministic, yet
 * proving the highlight tracks live input rather than a hard-coded pose.
 *
 * Reduced-motion is explicitly NOT forced here (it would veto the sensors by
 * design); a fine pointer is present on both desktop projects.
 *
 * Tagged `@visual` + `@safari`: the motion engine drives L4, the cross-browser
 * refraction path, so Safari carries its own accepted pixels.
 */
import { expect, test } from "@playwright/test"

const STORY_ID = "lab-panels--default"

const CELLS = [
  { platform: "ios", background: "diagonal" },
  { platform: "ios", background: "photo" },
] as const

test.describe("Glass engine · live pointer-tracked specular", () => {
  for (const cell of CELLS) {
    const name = `motion/${cell.platform}-${cell.background}-live.png`
    test(`live motion ${name}`, { tag: ["@visual", "@safari"] }, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "no-preference" })
      await page.setViewportSize({ width: 1100, height: 720 })
      const params = `l4=1&platform=${cell.platform}&bg=${cell.background}&motion=live`
      const globals = `labPlatform:${cell.platform};labBackground:${cell.background};labMotion:live;labLayout:solo`
      await page.goto(`/iframe.html?id=${STORY_ID}&viewMode=story&${params}&globals=${encodeURIComponent(globals)}`)

      // The live panes expose the smoothed light on their stack element.
      const pane = page.locator("[data-panel] [data-light-x]").first()
      await pane.waitFor()

      // Drive a real pointer to the pane's right-middle => light x springs toward +1.
      const box = await pane.boundingBox()
      if (box === null) throw new Error("live pane has no layout box")
      await page.mouse.move(box.x + box.width * 0.92, box.y + box.height * 0.5)

      // Wait for the spring to land at the moved target (not the resting pose).
      await expect
        .poll(async () => Number(await pane.getAttribute("data-light-x")), { timeout: 5000 })
        .toBeGreaterThan(0.5)
      await expect(pane).toHaveAttribute("data-light-settled", "true")

      await expect(page).toHaveScreenshot(name, { maxDiffPixelRatio: 0.02 })
    })
  }
})
