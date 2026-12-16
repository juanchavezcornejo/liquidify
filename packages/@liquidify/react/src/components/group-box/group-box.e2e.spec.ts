/**
 * GroupBox e2e + a11y + screenshot matrix.
 *
 * Drives the chrome-free Storybook surface (/iframe.html) in real Chromium:
 * the role="group" + conditional aria-labelledby contract across every
 * rendered card (the Content card, the Icons card, and the Layout outer +
 * inner cards), an axe accessibility scan with the HIG-warn policy
 * (ADR-0005), and full-viewport screenshot baselines across the platform ×
 * viewport matrix declared in spec.md ## Platforms. GroupBox is
 * non-interactive — no pointer/keyboard/focus tests of its own — so the
 * accessibility roles and the visual matrix are the regression floor. Per
 * spec's Acceptance criteria #3, the initial baseline covers the `Content`
 * and `Icons` StorySections; the `Layout` (nested) StorySection is a v0.1
 * follow-up (LQ-tbd).
 *
 * Mutation-Probe coverage: the screenshot baselines pin the rendered
 * label/content card geometry and the opaque grouped-background fill;
 * dropping the `--lq-color-bg-secondary` fill (or the nested one-shade-
 * lighter step) shifts the captured render and the baseline diff goes red.
 */
import { expect, test } from "@playwright/test"
import { runAxeWithHigPolicy } from "../../test-utils/axe"

const STORY = "/iframe.html?id=presentational-groupbox--default&viewMode=story&globals=labTheme:light;labContrast:auto"

const VIEWPORTS = [
  { name: "sm", width: 640, height: 480 },
  { name: "md", width: 768, height: 600 },
  { name: "lg", width: 1024, height: 700 },
  { name: "xl", width: 1280, height: 800 },
  { name: "2xl", width: 1536, height: 900 },
] as const

test.describe("GroupBox", () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      // Explicit fixture state prevents browser/OS scheme from changing baselines.
      document.documentElement.dataset.platform = "macos"
    })
  })

  test("role=group on every card, aria-labelledby present only when labelled", {
    tag: ["@safari", "@firefox"],
  }, async ({ page }) => {
    await page.goto(STORY)
    const groups = page.getByRole("group")
    await expect(groups.first()).toBeVisible()
    // Account + Terms + Storage (outer) + inner (label-less) = 4 cards.
    expect(await groups.count()).toBeGreaterThanOrEqual(4)
    const count = await groups.count()
    let labelledCount = 0
    let unlabelledCount = 0
    for (let i = 0; i < count; i++) {
      const group = groups.nth(i)
      const labelledby = await group.getAttribute("aria-labelledby")
      if (labelledby) labelledCount++
      else unlabelledCount++
    }
    expect(labelledCount).toBeGreaterThan(0)
    expect(unlabelledCount).toBeGreaterThan(0)
  })

  test("carries no tabindex — never part of the tab sequence", { tag: ["@safari", "@firefox"] }, async ({ page }) => {
    await page.goto(STORY)
    await expect(page.getByRole("group").first()).not.toHaveAttribute("tabindex")
  })

  test("never carries the lq-glass surface class — opaque, material-less", { tag: ["@safari", "@firefox"] }, async ({
    page,
  }) => {
    await page.goto(STORY)
    const groups = page.getByRole("group")
    const count = await groups.count()
    for (let i = 0; i < count; i++) {
      await expect(groups.nth(i)).not.toHaveClass(/lq-glass/)
    }
  })

  test("nested: the Layout section's inner card is a DOM descendant of the outer card", {
    tag: ["@safari", "@firefox"],
  }, async ({ page }) => {
    await page.goto(STORY)
    const boxes = page.locator(".lq-group-box")
    // Storybook mounts the story a tick after `load` — auto-wait for the first
    // card before counting, or the count races the mount and reads 0.
    await expect(boxes.first()).toBeVisible()
    expect(await boxes.count()).toBeGreaterThanOrEqual(2)
    // The nested pair are the last two .lq-group-box elements on the page
    // (outer "Storage" then inner label-less) per the Layout section order.
    const nestedCount = await page.locator(".lq-group-box .lq-group-box").count()
    expect(nestedCount).toBeGreaterThanOrEqual(1)
  })

  test("axe: no blocking accessibility violations (HIG-warn policy)", { tag: ["@safari", "@firefox"] }, async ({
    page,
  }) => {
    await page.goto(STORY)
    const blocking = await runAxeWithHigPolicy(page, ".lq-group-box")
    expect(blocking).toEqual([])
  })

  for (const vp of VIEWPORTS) {
    test(`screenshot baseline (${vp.name})`, { tag: "@visual" }, async ({ page }) => {
      // Full-viewport capture across the five widths is what makes the matrix
      // produce visually distinct baselines. Reduced motion keeps the capture
      // deterministic (GroupBox has no motion of its own, but the shared
      // engine seam still participates in the lifecycle).
      await page.emulateMedia({ reducedMotion: "reduce" })
      await page.setViewportSize({ width: vp.width, height: vp.height })
      await page.goto(STORY)
      await page.locator(".lq-group-box").first().waitFor()
      await page.evaluate(() => document.fonts.ready)
      await expect(page).toHaveScreenshot(`group-box-default-${vp.name}.png`, {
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
    await page.locator(".lq-group-box").first().waitFor()
    await page.evaluate(() => document.fonts.ready)
    const geometry = await page
      .locator(".lq-group-box")
      .first()
      .evaluate((el) => {
        const style = getComputedStyle(el)
        const text = el.querySelector(".lq-text")
        if (!text) throw new Error("Missing GroupBox label")
        const label = getComputedStyle(text)
        return {
          padding: style.paddingInlineStart,
          radius: style.borderRadius,
          labelSize: Number.parseFloat(label.fontSize),
        }
      })
    expect(geometry).toMatchObject({ padding: "24px", radius: "14px" })
    expect(Math.abs(geometry.labelSize - 14.84)).toBeLessThan(0.01)
    await expect(page).toHaveScreenshot(`group-box-cross-engine-md.png`, {
      maxDiffPixelRatio: 0.005,
      maxDiffPixels: 100,
    })
  })
})
