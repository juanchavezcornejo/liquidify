/**
 * LabeledContent e2e + a11y + screenshot matrix.
 *
 * Drives the chrome-free Storybook surface (/iframe.html) in real Chromium:
 * the role="group" + aria-labelledby single-accessible-element contract
 * across every rendered row (the four Content rows and the Icons row), an axe
 * accessibility scan with the HIG-warn policy (ADR-0005), and full-viewport
 * screenshot baselines across the platform × viewport matrix declared in
 * spec.md ## Platforms. LabeledContent is non-interactive — no
 * pointer/keyboard/focus tests of its own — so the accessibility roles and
 * the visual matrix are the regression floor. The baseline covers the
 * `Content` and `Icons` StorySections.
 *
 * Mutation-Probe coverage: the screenshot baselines pin the rendered
 * label/value row geometry; dropping a token mapping (e.g. the space-between
 * gap or the label/value colour split) shifts the captured layout and the
 * baseline diff goes red.
 */
import { expect, test } from "@playwright/test"
import { runAxeWithHigPolicy } from "../../test-utils/axe"

const STORY = "/iframe.html?id=presentational-labeledcontent--default&viewMode=story"

const VIEWPORTS = [
  { name: "sm", width: 640, height: 480 },
  { name: "md", width: 768, height: 600 },
  { name: "lg", width: 1024, height: 700 },
  { name: "xl", width: 1280, height: 800 },
  { name: "2xl", width: 1536, height: 900 },
] as const

test.describe("LabeledContent", () => {
  test("role=group with aria-labelledby on every row", { tag: ["@safari", "@firefox"] }, async ({ page }) => {
    await page.goto(STORY)
    const groups = page.getByRole("group")
    await expect(groups.first()).toBeVisible()
    // 4 Content rows + 1 Icons row.
    expect(await groups.count()).toBeGreaterThanOrEqual(5)
    const count = await groups.count()
    for (let i = 0; i < count; i++) {
      const group = groups.nth(i)
      const labelledby = await group.getAttribute("aria-labelledby")
      expect(labelledby).toBeTruthy()
    }
  })

  test("value-content: a ReactNode/string children row (Storage) renders its content trailing, same as a value-string row", {
    tag: ["@safari", "@firefox"],
  }, async ({ page }) => {
    await page.goto(STORY)
    const row = page.getByRole("group", { name: "Storage" })
    await expect(row).toBeVisible()
    await expect(row).toContainText("128 GB")
  })

  test("carries no tabindex — never part of the tab sequence", { tag: ["@safari", "@firefox"] }, async ({ page }) => {
    await page.goto(STORY)
    await expect(page.getByRole("group").first()).not.toHaveAttribute("tabindex")
  })

  test("no row carries the lq-glass surface — LabeledContent is glass-free", { tag: ["@safari", "@firefox"] }, async ({
    page,
  }) => {
    await page.goto(STORY)
    const groups = page.getByRole("group")
    // Await first paint before counting — goto resolves on `load`, ahead of
    // React hydration, so an immediate count races the render (mirrors the
    // guard in the "role=group … on every row" test above).
    await expect(groups.first()).toBeVisible()
    const count = await groups.count()
    for (let i = 0; i < count; i++) {
      await expect(groups.nth(i)).not.toHaveClass(/lq-glass/)
    }
  })

  test("axe: no blocking accessibility violations (HIG-warn policy)", { tag: ["@safari", "@firefox"] }, async ({
    page,
  }) => {
    await page.goto(STORY)
    const blocking = await runAxeWithHigPolicy(page, ".lq-labeled-content")
    expect(blocking).toEqual([])
  })

  for (const vp of VIEWPORTS) {
    test(`screenshot baseline (${vp.name})`, { tag: "@visual" }, async ({ page }) => {
      // Full-viewport capture across the five widths is what makes the matrix
      // produce visually distinct baselines. Reduced motion keeps the capture
      // deterministic (LabeledContent has no motion of its own, but the shared
      // engine seam still participates in the lifecycle).
      await page.emulateMedia({ reducedMotion: "reduce" })
      await page.setViewportSize({ width: vp.width, height: vp.height })
      await page.goto(STORY)
      await page.locator(".lq-labeled-content").first().waitFor()
      await expect(page).toHaveScreenshot(`labeled-content-default-${vp.name}.png`, {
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
    await page.locator(".lq-labeled-content").first().waitFor()
    await expect(page).toHaveScreenshot(`labeled-content-cross-engine-md.png`, {
      maxDiffPixelRatio: 0.005,
      maxDiffPixels: 100,
    })
  })
})
