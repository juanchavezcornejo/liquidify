/**
 * Button e2e + a11y + screenshot matrix — LQ-419.
 *
 * Drives the rendered Storybook surface (chrome-free /iframe.html) in real
 * Chromium: pointer + keyboard activation, an axe accessibility scan, the
 * Web Animations API hover assertion, and screenshot baselines across the
 * platform x viewport matrix declared in spec.md ## Platforms. Baselines land
 * under tests/__screenshots__/ (playwright.config snapshotPathTemplate) and
 * feed the step-09 review (LQ-420).
 *
 * No live Figma reference exists (see tmp/refs/button.md); the current render
 * is the accepted baseline per the LQ-419 decision.
 *
 * Browser matrix (audit §6.9/§9): the activation/hover/axe/forced-colors
 * behavior tests below are tagged `@browser-matrix` (playwright.config wires
 * that tag into the `visual-webkit` and `visual-firefox` projects too, in
 * addition to the default `visual`/Chromium project) so the behavioral
 * contract is proven on all three engines, not just Chromium. The screenshot
 * baselines stay `@visual`-only (Chromium) per the existing gate; one
 * representative per-engine visual state is added separately, tagged
 * `@safari`/`@firefox`, with its own engine-specific baseline.
 */
import { expect, test } from "@playwright/test"
import { runAxeWithHigPolicy } from "../../test-utils/axe"
import { expectForcedColorsFocusRing } from "../../test-utils/forced-colors"

const STORY = "/iframe.html?id=controls-button--default&viewMode=story"

const VIEWPORTS = [
  { name: "sm", width: 640, height: 480 },
  { name: "md", width: 768, height: 600 },
  { name: "lg", width: 1024, height: 700 },
  { name: "xl", width: 1280, height: 800 },
  { name: "2xl", width: 1536, height: 900 },
] as const

// Click-counting helper attaches a `_clicks` counter on the DOM node and a
// listener that bumps it. The intersection cast lives inline once per
// page.evaluate because the function body is serialised across the Node ↔
// browser boundary — a top-level type alias on the Node side never reaches
// the executed page context.

test.describe("Button", () => {
  test("activates on pointer click, Space, and Enter", { tag: "@browser-matrix" }, async ({ page }) => {
    await page.goto(STORY)
    const button = page.getByRole("button", { name: "Enabled" })
    await button.evaluate((node) => {
      const el = node as HTMLElement & { _clicks: number }
      el._clicks = 0
      el.addEventListener("click", () => {
        el._clicks += 1
      })
    })

    await button.click()
    await button.focus()
    await page.keyboard.press("Space")
    await page.keyboard.press("Enter")

    const clicks = await button.evaluate((node) => (node as HTMLElement & { _clicks: number })._clicks)
    expect(clicks).toBe(3)
  })

  test("hover schedules a Web Animations API animation", { tag: "@browser-matrix" }, async ({ page }) => {
    // The WAAPI hover pulse is gated on prefers-reduced-motion. Force the
    // CI runner's media preference to no-preference so the assertion never
    // races a reduced-motion default.
    await page.emulateMedia({ reducedMotion: "no-preference" })
    await page.goto(STORY)
    const button = page.getByRole("button", { name: "Enabled" })
    // The pulse runs for 120ms with no fill mode, so ANY post-hoc
    // getAnimations() read races the pulse window under load. Instrument the
    // WAAPI entry point BEFORE hovering instead: a counter bump on
    // Element.animate is immune to when the assertion lands.
    await page.evaluate(() => {
      const w = window as Window & { __animateCalls?: number }
      w.__animateCalls = 0
      const orig = Element.prototype.animate
      Element.prototype.animate = function patched(this: Element, ...args: Parameters<Element["animate"]>) {
        const win = window as Window & { __animateCalls?: number }
        win.__animateCalls = (win.__animateCalls ?? 0) + 1
        return orig.apply(this, args)
      }
    })
    await button.hover()
    await expect
      .poll(async () => await page.evaluate(() => (window as Window & { __animateCalls?: number }).__animateCalls), {
        timeout: 3000,
      })
      .toBeGreaterThan(0)
  })

  test("axe: no blocking accessibility violations (HIG-warn policy)", { tag: "@browser-matrix" }, async ({ page }) => {
    await page.goto(STORY)
    // Per ADR-0005, color-contrast violations on HIG-tokenised surfaces
    // warn but do not block; every other a11y rule still blocks.
    const blocking = await runAxeWithHigPolicy(page, ".lq-button")
    expect(blocking).toEqual([])
  })

  test("forced-colors: focus ring survives as a system outline (WCAG 2.4.7)", { tag: "@browser-matrix" }, async ({
    page,
  }) => {
    await page.goto(STORY)
    await expectForcedColorsFocusRing(page, page.getByRole("button", { name: "Enabled" }))
  })

  for (const vp of VIEWPORTS) {
    test(`screenshot baseline (${vp.name})`, { tag: "@visual" }, async ({ page }) => {
      // Capturing the full viewport (not just the button box) is the only
      // way the matrix produces 5 visually distinct baselines: the element
      // box renders identically at every viewport, so a locator screenshot
      // collapses the matrix into a 5-of-a-kind. Reduced motion is forced
      // to remove the WAAPI hover-pulse timing as a snapshot variable.
      await page.emulateMedia({ reducedMotion: "reduce" })
      await page.setViewportSize({ width: vp.width, height: vp.height })
      await page.goto(STORY)
      // Wait for the showcase to be attached so the layout has settled.
      // `.first()` gates on render — the Default story is a variant/size grid.
      await page.getByRole("button", { name: "Button" }).first().waitFor()
      await expect(page).toHaveScreenshot(`button-default-${vp.name}.png`, {
        maxDiffPixelRatio: 0.005,
        maxDiffPixels: 100,
      })
      if (vp.name === "md") {
        // Pair the disabled-state baseline with a functional assertion (audit
        // §9-A "Link-disabled lesson") so a visually-plausible-but-broken
        // disabled render can never become the canonical screenshot: the
        // States & Content section's "Disabled" button must actually suppress
        // clicks AND stay out of the tab order (Shape N), not merely look dim.
        // Runs AFTER the screenshot so the interaction can't perturb the
        // captured pixels (force-click leaves a lingering :active/hover paint).
        const disabledButton = page.getByRole("button", { name: "Disabled" })
        await disabledButton.evaluate((node) => {
          const el = node as HTMLElement & { _clicks: number }
          el._clicks = 0
          el.addEventListener("click", () => {
            el._clicks += 1
          })
        })
        await disabledButton.click({ force: true })
        const disabledClicks = await disabledButton.evaluate(
          (node) => (node as HTMLElement & { _clicks: number })._clicks,
        )
        expect(disabledClicks).toBe(0)
        await expect(disabledButton).toBeDisabled()
      }
    })
  }

  // The Icons section lives on the Default page below the fold, so the
  // viewport screenshots above don't capture it. Screenshot just the icon row
  // (a locator) to keep visual regression on the leading/trailing/icon-only
  // slots AND the glyph-inherits-label-colour behaviour.
  test("icons inherit label colour (Icons section)", { tag: "@visual" }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.setViewportSize({ width: 768, height: 600 })
    await page.goto(STORY)
    const confirm = page.getByRole("button", { name: "Confirm" })
    await confirm.scrollIntoViewIfNeeded()
    // The Row wrapping the three icon buttons is the button's flex-row parent.
    const row = confirm.locator("..")
    await expect(row).toHaveScreenshot("button-icons.png", {
      maxDiffPixelRatio: 0.005,
      maxDiffPixels: 100,
    })
  })

  // asChild + disabled anchor (charter §3 Shape A, P0.B4) — the merged <a>
  // must hard-suppress activation in a REAL browser: pointer press and hover
  // produce no navigation and no glass data-pop, while the root stays
  // focusable. Paired with its own baseline per the §9
  // baseline-plus-assertion rule; the screenshot is captured FIRST so the
  // interactions cannot perturb the accepted pixels.
  test("asChild disabled anchor: no navigation, no pop (AsChildDisabled story)", { tag: "@visual" }, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.setViewportSize({ width: 640, height: 480 })
    await page.goto("/iframe.html?id=controls-button--as-child-disabled&viewMode=story")
    const link = page.getByRole("link", { name: "Open settings" })
    await expect(link).toHaveAttribute("aria-disabled", "true")
    await expect(link).toHaveAttribute("data-variant", "glass")
    await expect(page).toHaveScreenshot("button-aschild-disabled.png", {
      maxDiffPixelRatio: 0.005,
      maxDiffPixels: 100,
    })
    const urlBefore = page.url()
    // Hover + pointer press (force: the disabled surface is pointer-events:
    // none, so actionability would otherwise wait forever) — no pop, and the
    // href="#navigated" fragment must never land in the URL.
    await link.hover({ force: true })
    await link.click({ force: true })
    // A programmatic click bypasses pointer-events entirely and dispatches a
    // real activation into React — the handler itself must preventDefault.
    await link.evaluate((node) => (node as HTMLElement).click())
    expect(page.url()).toBe(urlBefore)
    expect(page.url()).not.toContain("#navigated")
    await expect(link).not.toHaveAttribute("data-pop")
    // Shape A: the disabled asChild root STAYS focusable.
    await link.focus()
    await expect(link).toBeFocused()
  })

  // The translucent variant has no SwiftUI buttonStyle analogue (spec.md §
  // Variants) and is kept out of the Styles demo-mirror grid, so it gets its
  // own exported story ID. Screenshot paired with a functional assertion
  // (data-variant renders) per the §9 baseline-plus-assertion rule.
  // Browser matrix (audit §6.9/§9): one representative visual state captured
  // on WebKit and Firefox in addition to Chromium — NOT a replacement for the
  // Chromium `@visual` matrix above, an engine-specific baseline alongside it
  // (own filename, own `{projectName}` snapshot folder — no existing baseline
  // is touched). Paired with the same functional assertion the Chromium
  // baseline carries (audit §9 baseline-plus-assertion rule).
  test("browser-matrix: enabled button renders (per-engine visual)", { tag: ["@safari", "@firefox"] }, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.setViewportSize({ width: 768, height: 600 })
    await page.goto(STORY)
    const button = page.getByRole("button", { name: "Enabled" })
    await expect(button).toBeVisible()
    await expect(button).toHaveScreenshot("button-browser-matrix-enabled.png", {
      maxDiffPixelRatio: 0.01,
      maxDiffPixels: 150,
    })
  })

  test("translucent variant renders (Translucent story)", { tag: "@visual" }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.setViewportSize({ width: 640, height: 480 })
    await page.goto("/iframe.html?id=controls-button--translucent&viewMode=story")
    const button = page.getByRole("button", { name: "Button" })
    await expect(button).toHaveAttribute("data-variant", "translucent")
    await expect(page).toHaveScreenshot("button-translucent.png", {
      maxDiffPixelRatio: 0.005,
      maxDiffPixels: 100,
    })
  })
})
