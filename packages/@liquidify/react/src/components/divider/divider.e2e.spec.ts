/**
 * Divider e2e + a11y + screenshot matrix.
 *
 * Drives the chrome-free Storybook surface (/iframe.html) in real Chromium:
 * the role="separator" contract with aria-orientation mirroring each
 * instance's orientation, an axe accessibility scan with the HIG-warn policy
 * (ADR-0005), and full-viewport screenshot baselines across the platform ×
 * viewport matrix declared in spec.md ## Platforms. Divider is
 * non-interactive — no pointer/keyboard/focus tests of its own (it is never
 * part of the tab sequence) — so the accessibility roles and the visual
 * matrix are the regression floor. Per spec's Acceptance criteria #3, the
 * initial baseline covers the `Layout` StorySection (both `horizontal` and
 * `vertical` orientation values); the `Translucent` StorySection is a v0.1
 * follow-up (LQ-tbd).
 *
 * Mutation-Probe coverage: the screenshot baselines pin the rendered
 * hairline geometry and separator colour; dropping the scheme-aware
 * system-gray-3 fill, the `--lq-space-1` thickness, or the `--lq-space-8`
 * default margin shifts the captured render and the baseline diff goes red.
 *
 * Browser matrix (audit §6.9 / P1.9): the behavioral/a11y tests below carry
 * `@safari`/`@firefox` tags so `visual-webkit` and `visual-firefox`
 * (playwright.config.ts) run them alongside the untagged `visual` (Chromium)
 * project. One representative cross-engine screenshot is added at the `md`
 * breakpoint — the existing per-viewport Chromium baselines above are
 * untouched; WebKit/Firefox baselines for the new representative test are
 * generated on first run on a machine with those engines installed
 * (expected-if-installed locally, per the Phase 4 browser matrix task).
 */
import { expect, test } from "@playwright/test"
import { runAxeWithHigPolicy } from "../../test-utils/axe"

const STORY = "/iframe.html?id=presentational-divider--default&viewMode=story"

const VIEWPORTS = [
  { name: "sm", width: 640, height: 480 },
  { name: "md", width: 768, height: 600 },
  { name: "lg", width: 1024, height: 700 },
  { name: "xl", width: 1280, height: 800 },
  { name: "2xl", width: 1536, height: 900 },
] as const

test.describe("Divider", () => {
  test("role=separator on every rendered rule", { tag: ["@safari", "@firefox"] }, async ({ page }) => {
    await page.goto(STORY)
    const separators = page.getByRole("separator")
    await expect(separators.first()).toBeVisible()
    // Above|Between (2 horizontal) + Below section's Left|Middle|Right (2
    // vertical) + the Translucent section's horizontal rule = 5.
    expect(await separators.count()).toBeGreaterThanOrEqual(5)
  })

  test("Layout section: horizontal rules carry aria-orientation=horizontal", { tag: ["@safari", "@firefox"] }, async ({
    page,
  }) => {
    await page.goto(STORY)
    const horizontal = page.locator('.lq-divider[data-orientation="horizontal"]').first()
    await expect(horizontal).toHaveAttribute("aria-orientation", "horizontal")
  })

  test("Layout section: vertical rules carry aria-orientation=vertical", { tag: ["@safari", "@firefox"] }, async ({
    page,
  }) => {
    await page.goto(STORY)
    const vertical = page.locator('.lq-divider[data-orientation="vertical"]').first()
    await expect(vertical).toBeVisible()
    await expect(vertical).toHaveAttribute("aria-orientation", "vertical")
  })

  test("carries no tabindex — never part of the tab sequence", { tag: ["@safari", "@firefox"] }, async ({ page }) => {
    await page.goto(STORY)
    await expect(page.getByRole("separator").first()).not.toHaveAttribute("tabindex")
  })

  test("never carries the lq-glass surface class — material-less by construction", {
    tag: ["@safari", "@firefox"],
  }, async ({ page }) => {
    await page.goto(STORY)
    const separators = page.getByRole("separator")
    const count = await separators.count()
    for (let i = 0; i < count; i++) {
      await expect(separators.nth(i)).not.toHaveClass(/lq-glass/)
    }
  })

  test("axe: no blocking accessibility violations (HIG-warn policy)", { tag: ["@safari", "@firefox"] }, async ({
    page,
  }) => {
    await page.goto(STORY)
    const blocking = await runAxeWithHigPolicy(page, ".lq-divider")
    expect(blocking).toEqual([])
  })

  for (const vp of VIEWPORTS) {
    test(`screenshot baseline (${vp.name})`, { tag: "@visual" }, async ({ page }) => {
      // Full-viewport capture across the five widths is what makes the matrix
      // produce visually distinct baselines. Reduced motion keeps the capture
      // deterministic (Divider has no motion of its own, but the shared
      // engine seam still participates in the lifecycle).
      await page.emulateMedia({ reducedMotion: "reduce" })
      await page.setViewportSize({ width: vp.width, height: vp.height })
      await page.goto(STORY)
      await page.locator(".lq-divider").first().waitFor()
      await expect(page).toHaveScreenshot(`divider-default-${vp.name}.png`, {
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
    await page.locator(".lq-divider").first().waitFor()
    await expect(page).toHaveScreenshot(`divider-cross-engine-md.png`, {
      maxDiffPixelRatio: 0.005,
      maxDiffPixels: 100,
    })
  })
})
