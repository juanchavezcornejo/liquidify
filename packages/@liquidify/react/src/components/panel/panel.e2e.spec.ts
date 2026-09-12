/**
 * Panel e2e + a11y + screenshot matrix.
 *
 * Drives the chrome-free Storybook surface (/iframe.html) in real Chromium:
 * the role="group" + conditional aria-labelledby contract across every
 * rendered card, the live glass surface (the axis GroupBox's suite asserts the
 * inverse of), an axe accessibility scan with the HIG-warn policy (ADR-0005),
 * and full-viewport screenshot baselines across the platform × viewport matrix
 * declared in spec.md ## Platforms. Panel is non-interactive — no
 * pointer/keyboard/focus tests of its own — so the accessibility roles and the
 * visual matrix are the regression floor. Per spec's Acceptance criteria #3,
 * the baseline covers the `Content` and `Styles` StorySections; the `Icons`
 * StorySection is a v0.1 follow-up (LQ-tbd).
 *
 * Per the spec's carried reference caveat, these baselines are
 * self-referential regression locks — no authenticated glass-panel simulator
 * frame exists to grade against yet, so they pin Panel against itself rather
 * than against the demo-app render.
 *
 * Mutation-Probe coverage: the screenshot baselines pin the rendered card
 * geometry and the resolved glass tiers; dropping the engine's spread from the
 * root (the GroupBox posture) removes the blur/specular edge from every
 * captured card and the baseline diff goes red.
 */
import { expect, test } from "@playwright/test"
import { runAxeWithHigPolicy } from "../../test-utils/axe"

const STORY = "/iframe.html?id=presentational-panel--default&viewMode=story"

const VIEWPORTS = [
  { name: "sm", width: 640, height: 480 },
  { name: "md", width: 768, height: 600 },
  { name: "lg", width: 1024, height: 700 },
  { name: "xl", width: 1280, height: 800 },
  { name: "2xl", width: 1536, height: 900 },
] as const

test.describe("Panel", () => {
  test("role=group on every card, each labelled by its own title", {
    tag: ["@safari", "@firefox"],
  }, async ({ page }) => {
    await page.goto(STORY)
    const groups = page.getByRole("group")
    await expect(groups.first()).toBeVisible()
    // Account + Terms + Frosted + Regular + Clear = 5 cards.
    expect(await groups.count()).toBeGreaterThanOrEqual(5)
    const count = await groups.count()
    for (let i = 0; i < count; i++) {
      await expect(groups.nth(i)).toHaveAttribute("aria-labelledby", /.+/)
    }
  })

  test("carries no tabindex — never part of the tab sequence", { tag: ["@safari", "@firefox"] }, async ({ page }) => {
    await page.goto(STORY)
    await expect(page.getByRole("group").first()).not.toHaveAttribute("tabindex")
  })

  test("every card carries the lq-glass surface class — the GroupBox inverse", {
    tag: ["@safari", "@firefox"],
  }, async ({ page }) => {
    await page.goto(STORY)
    const panels = page.locator(".lq-panel")
    await expect(panels.first()).toBeVisible()
    const count = await panels.count()
    expect(count).toBeGreaterThanOrEqual(5)
    for (let i = 0; i < count; i++) {
      await expect(panels.nth(i)).toHaveClass(/lq-glass/)
    }
  })

  test("the Styles section resolves all three material tiers", { tag: ["@safari", "@firefox"] }, async ({ page }) => {
    await page.goto(STORY)
    await expect(page.locator(".lq-panel").first()).toBeVisible()
    for (const material of ["frosted", "regular", "clear"] as const) {
      await expect(page.locator(`.lq-panel[data-glass-material="${material}"]`).first()).toBeVisible()
    }
  })

  test("resolves a real backdrop-filter — the surface is live glass, not a flat fill", {
    tag: ["@safari", "@firefox"],
  }, async ({ page }) => {
    await page.goto(STORY)
    const panel = page.locator(".lq-panel").first()
    await expect(panel).toBeVisible()
    // The engine owns the filter; assert only that SOMETHING resolved, so the
    // test survives a tier retune but fails if the glass seam is unwired.
    const filter = await panel.evaluate((el) => getComputedStyle(el).backdropFilter)
    expect(filter).not.toBe("none")
    expect(filter).not.toBe("")
  })

  test("paints no opaque background — the backdrop lenses through", { tag: ["@safari", "@firefox"] }, async ({
    page,
  }) => {
    await page.goto(STORY)
    const panel = page.locator(".lq-panel").first()
    await expect(panel).toBeVisible()
    const bg = await panel.evaluate((el) => getComputedStyle(el).backgroundColor)
    // The engine's fill is a translucent token; a fully opaque alpha=1 colour
    // would mean Panel had regressed into GroupBox's posture.
    expect(bg).not.toMatch(/^rgb\(/)
  })

  test("axe: no blocking accessibility violations (HIG-warn policy)", { tag: ["@safari", "@firefox"] }, async ({
    page,
  }) => {
    await page.goto(STORY)
    const blocking = await runAxeWithHigPolicy(page, ".lq-panel")
    expect(blocking).toEqual([])
  })

  for (const vp of VIEWPORTS) {
    test(`screenshot baseline (${vp.name})`, { tag: "@visual" }, async ({ page }) => {
      // Full-viewport capture across the five widths is what makes the matrix
      // produce visually distinct baselines. Reduced motion keeps the capture
      // deterministic (Panel has no motion of its own, but the shared engine
      // seam still participates in the lifecycle).
      await page.emulateMedia({ reducedMotion: "reduce" })
      await page.setViewportSize({ width: vp.width, height: vp.height })
      await page.goto(STORY)
      await page.locator(".lq-panel").first().waitFor()
      await expect(page).toHaveScreenshot(`panel-default-${vp.name}.png`, {
        maxDiffPixelRatio: 0.005,
        maxDiffPixels: 100,
      })
    })
  }

  // Representative cross-engine visual state (audit §6.9 / P1.9 browser
  // matrix): a single `md` breakpoint capture tagged for both WebKit and
  // Firefox, distinct from the Chromium-only per-viewport baselines above.
  // Each project's baseline lives under its own `{projectName}` snapshot
  // subfolder (playwright.config.ts snapshotPathTemplate) so none collide
  // with the per-viewport Chromium baselines. Cross-engine matters more for
  // Panel than for GroupBox: backdrop-filter support is the axis that varies.
  test("screenshot baseline — cross-engine representative (md)", { tag: ["@visual", "@safari", "@firefox"] }, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.setViewportSize({ width: 768, height: 600 })
    await page.goto(STORY)
    await page.locator(".lq-panel").first().waitFor()
    await expect(page).toHaveScreenshot(`panel-cross-engine-md.png`, {
      maxDiffPixelRatio: 0.005,
      maxDiffPixels: 100,
    })
  })
})
