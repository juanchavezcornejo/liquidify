/**
 * EmptyState e2e + a11y + screenshot matrix.
 *
 * Drives the chrome-free Storybook surface (/iframe.html) in real Chromium:
 * an axe accessibility scan with the HIG-warn policy (ADR-0005) and
 * full-viewport screenshot baselines across the platform × viewport matrix
 * declared in spec.md ## Platforms. EmptyState is non-interactive — no
 * pointer/keyboard/focus tests of its own (any interaction belongs to the
 * caller's `children`) — so the accessibility roles and the visual matrix are
 * the regression floor. Per spec's Acceptance criteria #3, the initial
 * baseline covers the Default story (the `described`, `search`, and
 * `actionable` compositions rendered together).
 *
 * Mutation-Probe coverage: the screenshot baselines pin the rendered icon /
 * title / description stack; dropping a token mapping (e.g. the title's
 * `--lq-font-size-title2`) shifts the captured layout and the baseline diff
 * goes red.
 */
import { expect, test } from "@playwright/test"
import { runAxeWithHigPolicy } from "../../test-utils/axe"

const STORY = "/iframe.html?id=presentational-emptystate--default&viewMode=story"

const VIEWPORTS = [
  { name: "sm", width: 640, height: 480 },
  { name: "md", width: 768, height: 600 },
  { name: "lg", width: 1024, height: 700 },
  { name: "xl", width: 1280, height: 800 },
  { name: "2xl", width: 1536, height: 900 },
] as const

test.describe("EmptyState", () => {
  test("role=region, aria-labelledby the title", async ({ page }) => {
    await page.goto(STORY)
    const region = page.getByRole("region").first()
    await expect(region).toBeVisible()
    const labelledby = await region.getAttribute("aria-labelledby")
    expect(labelledby).toBeTruthy()
  })

  test("never renders role=alert (an empty state is not an error)", async ({ page }) => {
    await page.goto(STORY)
    await expect(page.getByRole("alert")).toHaveCount(0)
  })

  test("axe: no blocking accessibility violations (HIG-warn policy)", async ({ page }) => {
    await page.goto(STORY)
    const blocking = await runAxeWithHigPolicy(page, ".lq-empty-state")
    expect(blocking).toEqual([])
  })

  for (const vp of VIEWPORTS) {
    test(`screenshot baseline (${vp.name})`, { tag: "@visual" }, async ({ page }) => {
      // Full-viewport capture across the five widths is what makes the matrix
      // produce visually distinct baselines. Reduced motion keeps the capture
      // deterministic (EmptyState has no motion of its own, and — per the
      // Phase 3 migration — no glass engine lifecycle to settle either).
      await page.emulateMedia({ reducedMotion: "reduce" })
      await page.setViewportSize({ width: vp.width, height: vp.height })
      await page.goto(STORY)
      await page.locator(".lq-empty-state").first().waitFor()
      await expect(page).toHaveScreenshot(`empty-state-default-${vp.name}.png`, {
        maxDiffPixelRatio: 0.005,
        maxDiffPixels: 100,
      })
    })
  }
})
