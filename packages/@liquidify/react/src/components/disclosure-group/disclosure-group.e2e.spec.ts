/**
 * DisclosureGroup e2e + a11y + screenshot matrix — LQ-721.
 *
 * Drives the rendered Storybook surface (chrome-free /iframe.html) in real
 * Chromium: the WAI-ARIA Disclosure aria-expanded/aria-controls contract, a
 * pointer click and Space/Enter keyboard activation each toggling the
 * content region, an axe accessibility scan with the HIG-warn policy
 * (ADR-0005), and screenshot baselines — light + dark per spec.md Platforms —
 * across the platform × viewport matrix for the `States & Content`
 * StorySection. Per spec Acceptance criterion #3, `Translucent` and `Content`
 * StorySection screenshot coverage is a v0.1 follow-up (LQ-tbd).
 *
 * Mutation-Probe coverage: an assertion that reads aria-expanded before and
 * after a header click — dropping DisclosureGroup's `setExpanded` call from
 * the header's onClick leaves aria-expanded unchanged and the test goes red.
 *
 * Browser matrix (audit §6.9/§9): every behavioral test below carries
 * `@safari` + `@firefox` so it also runs under the `visual-webkit` /
 * `visual-firefox` Playwright projects (playwright.config `grep`), in
 * addition to the ungrepped `visual` (Chromium) project which always runs
 * everything. The Chromium `@visual` screenshot/state-baseline matrix is
 * untouched — one representative rest-state case is duplicated per non-
 * Chromium engine so each gets its own reviewed baseline under its own
 * `{projectName}` directory (tests/__screenshots__/.../visual-webkit/,
 * .../visual-firefox/). WebKit/Firefox glass renders without the
 * SVG-filter-in-backdrop by design (LQ-70B grandfather) — the two committed
 * baselines here are a first capture pending human pixel review, not yet a
 * pre-push gate (visual_regression.py GATE_PROJECTS stays chromium-only).
 */
import { expect, test } from "@playwright/test"
import { runAxeWithHigPolicy } from "../../test-utils/axe"
import { expectForcedColorsFocusRing } from "../../test-utils/forced-colors"

const STORY = "/iframe.html?id=controls-disclosuregroup--default&viewMode=story"

// Runs the behavioral matrix under WebKit + Firefox in addition to the
// ungrepped Chromium `visual` project (playwright.config projects[].grep).
const CROSS_ENGINE = ["@safari", "@firefox"]

const VIEWPORTS = [
  { name: "sm", width: 640, height: 480 },
  { name: "md", width: 768, height: 600 },
  { name: "lg", width: 1024, height: 700 },
  { name: "xl", width: 1280, height: 800 },
  { name: "2xl", width: 1536, height: 900 },
] as const

test.describe("DisclosureGroup", () => {
  test("the expanded 'Advanced options' header carries aria-expanded=true and a resolvable aria-controls", {
    tag: CROSS_ENGINE,
  }, async ({ page }) => {
    await page.goto(STORY)
    const header = page.getByRole("button", { name: "Advanced options" })
    await expect(header).toHaveAttribute("aria-expanded", "true")
    const controls = await header.getAttribute("aria-controls")
    expect(controls).toBeTruthy()
    await expect(page.locator(`#${controls}`)).toBeVisible()
  })

  test("the collapsed 'Collapsed by default' header carries aria-expanded=false and no content in the DOM", {
    tag: CROSS_ENGINE,
  }, async ({ page }) => {
    await page.goto(STORY)
    const header = page.getByRole("button", { name: "Collapsed by default" })
    await expect(header).toHaveAttribute("aria-expanded", "false")
    const controls = await header.getAttribute("aria-controls")
    expect(controls).toBeTruthy()
    await expect(page.locator(`#${controls}`)).toHaveCount(0)
  })

  test("a pointer click on the header toggles the content region", { tag: CROSS_ENGINE }, async ({ page }) => {
    await page.goto(STORY)
    const header = page.getByRole("button", { name: "Collapsed by default" })
    await expect(header).toHaveAttribute("aria-expanded", "false")
    await header.click()
    await expect(header).toHaveAttribute("aria-expanded", "true")
    await expect(page.getByText("Hidden until opened.")).toBeVisible()
    await header.click()
    await expect(header).toHaveAttribute("aria-expanded", "false")
    await expect(page.getByText("Hidden until opened.")).toHaveCount(0)
  })

  test("Space and Enter both toggle the header (WAI-ARIA Disclosure keyboard pattern)", { tag: CROSS_ENGINE }, async ({
    page,
  }) => {
    await page.goto(STORY)
    const header = page.getByRole("button", { name: "Collapsed by default" })
    await header.focus()
    await page.keyboard.press("Space")
    await expect(header).toHaveAttribute("aria-expanded", "true")
    await page.keyboard.press("Enter")
    await expect(header).toHaveAttribute("aria-expanded", "false")
  })

  test("a nested DisclosureGroup toggles independently of its parent (no accordion coordination)", {
    tag: CROSS_ENGINE,
  }, async ({ page }) => {
    await page.goto(STORY)
    const network = page.getByRole("button", { name: "Network" })
    const wifi = page.getByRole("button", { name: "Wi-Fi" })
    await expect(network).toHaveAttribute("aria-expanded", "true")
    await expect(wifi).toHaveAttribute("aria-expanded", "false")
    await wifi.click()
    await expect(wifi).toHaveAttribute("aria-expanded", "true")
    await expect(page.getByText("Liquid-5G", { exact: true })).toBeVisible()
    // The sibling "Cellular" group is untouched.
    await expect(page.getByRole("button", { name: "Cellular" })).toHaveAttribute("aria-expanded", "false")
  })

  test("axe: no blocking accessibility violations (HIG-warn policy)", { tag: CROSS_ENGINE }, async ({ page }) => {
    await page.goto(STORY)
    const blocking = await runAxeWithHigPolicy(page, ".lq-disclosure-group")
    expect(blocking).toEqual([])
  })

  test("forced-colors: focus ring survives as a system outline (WCAG 2.4.7)", { tag: CROSS_ENGINE }, async ({
    page,
  }) => {
    await page.goto(STORY)
    await expectForcedColorsFocusRing(page, page.getByRole("button", { name: "Advanced options" }))
  })

  // Per-state visual baselines (state_baselines gate).
  test("state baseline: disabled", { tag: "@visual" }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.goto(STORY)
    const header = page.getByRole("button", { name: "Disabled" })
    await header.scrollIntoViewIfNeeded()
    await expect(header).toHaveScreenshot("disclosure-group-disabled.png", {
      maxDiffPixelRatio: 0.005,
      maxDiffPixels: 100,
    })
  })

  test("state baseline: focused", { tag: "@visual" }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.goto(STORY)
    const header = page.getByRole("button", { name: "Advanced options" })
    await header.focus()
    await expect(header).toBeFocused()
    await expect(header).toHaveScreenshot("disclosure-group-focused.png", {
      maxDiffPixelRatio: 0.005,
      maxDiffPixels: 100,
    })
  })

  for (const vp of VIEWPORTS) {
    test(`screenshot baseline (${vp.name})`, { tag: "@visual" }, async ({ page }) => {
      // Full-viewport capture across the five widths is what makes the matrix
      // produce visually distinct baselines. Reduced motion removes the
      // chevron rotation tween as a snapshot variable.
      await page.emulateMedia({ reducedMotion: "reduce" })
      await page.setViewportSize({ width: vp.width, height: vp.height })
      await page.goto(STORY)
      await page.locator(".lq-disclosure-group").first().waitFor()
      await expect(page).toHaveScreenshot(`disclosure-group-default-${vp.name}.png`, {
        maxDiffPixelRatio: 0.005,
        maxDiffPixels: 100,
      })
    })
  }

  // Representative per-engine visual states (audit §6.9 tiered fix): one
  // rest-state capture each for WebKit and Firefox, at the `md` viewport
  // used across the suite's non-matrix screenshot tests. Baselines are
  // per-`{projectName}` (playwright.config snapshotPathTemplate) so these
  // never collide with the Chromium `visual` PNGs above.
  test("screenshot baseline, webkit", { tag: ["@visual", "@safari"] }, async ({ page }, testInfo) => {
    // The `visual` (Chromium) project has no grep — it runs every test,
    // including this one. Skip there: this baseline is keyed to WebKit's
    // render and only makes sense under `visual-webkit`.
    test.skip(testInfo.project.name !== "visual-webkit", "WebKit-only baseline")
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.setViewportSize({ width: 768, height: 600 })
    await page.goto(STORY)
    await page.locator(".lq-disclosure-group").first().waitFor()
    await expect(page).toHaveScreenshot("disclosure-group-default-webkit-md.png", {
      maxDiffPixelRatio: 0.005,
      maxDiffPixels: 50,
    })
  })

  test("screenshot baseline, firefox", { tag: ["@visual", "@firefox"] }, async ({ page }, testInfo) => {
    // Same rationale as the WebKit case above, mirrored for `visual-firefox`.
    test.skip(testInfo.project.name !== "visual-firefox", "Firefox-only baseline")
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.setViewportSize({ width: 768, height: 600 })
    await page.goto(STORY)
    await page.locator(".lq-disclosure-group").first().waitFor()
    await expect(page).toHaveScreenshot("disclosure-group-default-firefox-md.png", {
      maxDiffPixelRatio: 0.005,
      maxDiffPixels: 50,
    })
  })
})
