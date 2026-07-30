/**
 * Toggle `variant="checkbox"` e2e + a11y + screenshot matrix — LQ-752.
 *
 * The `.toggleStyle(.checkbox)` analogue (macOS `CheckboxToggleStyle`) — a
 * small leading glass box with a trailing label, no thumb / no liquid-lens.
 * Authored design-first from Apple HIG (ADR-0005); it has no simulator
 * oracle (macOS-only, absent from the iOS demo-app — spec.md `## Platforms`),
 * so unlike the `"switch"` twin (`toggle.e2e.spec.ts`) there is no measured-
 * render parity claim here — only the functional contract + one baseline per
 * viewport, exactly mirroring the switch suite's structure.
 *
 * Drives the "Checkbox style" section of the `Controls/Toggle` Default story —
 * a `role="checkbox"` sample set covering off / on / mixed / disabled /
 * small, sharing the page with the switch sections. Every sample's accessible
 * name is prefixed "Checkbox" so it never collides with a switch of the same
 * state name ("Off", "Small on", …) elsewhere on that page.
 *
 * Mutation-Probe coverage (once implemented): a flip assertion that reads
 * aria-checked before and after activation — flipping the checkbox `commit`
 * to a no-op leaves aria-checked unchanged and the test goes red.
 */
import { expect, test } from "@playwright/test"
import { runAxeWithHigPolicy } from "../../test-utils/axe"
import { expectForcedColorsFocusRing } from "../../test-utils/forced-colors"

const STORY = "/iframe.html?id=controls-toggle--default&viewMode=story"

const VIEWPORTS = [
  { name: "sm", width: 640, height: 480 },
  { name: "md", width: 768, height: 600 },
  { name: "lg", width: 1024, height: 700 },
  { name: "xl", width: 1280, height: 800 },
  { name: "2xl", width: 1536, height: 900 },
] as const

test.describe("Toggle — checkbox variant", () => {
  test('renders role="checkbox" (not role="switch") with the resolved aria-checked', {
    tag: "@browser-matrix",
  }, async ({ page }) => {
    await page.goto(STORY)
    const box = page.getByRole("checkbox", { name: "Checkbox off", exact: true })
    await expect(box).toHaveAttribute("aria-checked", "false")
    expect(await page.getByRole("switch", { name: "Checkbox off", exact: true }).count()).toBe(0)
  })

  test("flips on pointer click and toggles aria-checked", { tag: "@browser-matrix" }, async ({ page }) => {
    await page.goto(STORY)
    const box = page.getByRole("checkbox", { name: "Checkbox off", exact: true })
    await box.click()
    await expect(box).toHaveAttribute("aria-checked", "true")
  })

  test("Space toggles a focused checkbox", { tag: "@browser-matrix" }, async ({ page }) => {
    await page.goto(STORY)
    const box = page.getByRole("checkbox", { name: "Checkbox off", exact: true })
    await box.focus()
    await page.keyboard.press("Space")
    await expect(box).toHaveAttribute("aria-checked", "true")
  })

  test("mixed sample renders aria-checked=mixed with a dash glyph", { tag: "@browser-matrix" }, async ({ page }) => {
    await page.goto(STORY)
    const mixed = page.getByRole("checkbox", { name: "Mixed", exact: true })
    await expect(mixed).toHaveAttribute("aria-checked", "mixed")
    await expect(mixed.locator('[data-glyph="dash"]')).toBeVisible()
  })

  test("activating the mixed sample commits a concrete checked state", { tag: "@browser-matrix" }, async ({ page }) => {
    await page.goto(STORY)
    const mixed = page.getByRole("checkbox", { name: "Mixed", exact: true })
    await mixed.click()
    await expect(mixed).toHaveAttribute("aria-checked", "true")
  })

  test("disabled checkbox does not respond to a click", { tag: "@browser-matrix" }, async ({ page }) => {
    await page.goto(STORY)
    const disabled = page.getByRole("checkbox", { name: "Checkbox disabled", exact: true })
    await expect(disabled).toBeDisabled()
    await disabled.click({ force: true })
    await expect(disabled).toHaveAttribute("aria-checked", "false")
  })

  test("axe: no blocking accessibility violations (HIG-warn policy)", { tag: "@browser-matrix" }, async ({ page }) => {
    await page.goto(STORY)
    const blocking = await runAxeWithHigPolicy(page, '[data-variant="checkbox"]')
    expect(blocking).toEqual([])
  })

  test("forced-colors: focus ring survives as a system outline (WCAG 2.4.7)", { tag: "@browser-matrix" }, async ({
    page,
  }) => {
    await page.goto(STORY)
    await expectForcedColorsFocusRing(page, page.getByRole("checkbox", { name: "Checkbox off", exact: true }))
  })

  test("checked box tint auto-defaults to accent (O1), diverging from the switch's green", {
    tag: "@browser-matrix",
  }, async ({ page }) => {
    await page.goto(STORY)
    const on = page.getByRole("checkbox", { name: "Checkbox on", exact: true })
    await expect(on).toHaveAttribute("data-tint", "accent")
  })

  test("Sizes: small on/off carry data-size and the resolved aria-checked", { tag: "@browser-matrix" }, async ({
    page,
  }) => {
    await page.goto(STORY)
    const smallOn = page.getByRole("checkbox", { name: "Checkbox small on", exact: true })
    const smallOff = page.getByRole("checkbox", { name: "Checkbox small off", exact: true })
    await expect(smallOn).toHaveAttribute("data-size", "small")
    await expect(smallOn).toHaveAttribute("aria-checked", "true")
    await expect(smallOff).toHaveAttribute("data-size", "small")
    await expect(smallOff).toHaveAttribute("aria-checked", "false")
  })

  for (const vp of VIEWPORTS) {
    test(`screenshot baseline (${vp.name})`, { tag: "@visual" }, async ({ page }) => {
      // Scoped to the "Checkbox style" block, not the full viewport: the page
      // as a whole is already baselined by toggle.e2e.spec.ts, so only the
      // checkbox row is new surface here. Reduced motion removes the fade/wash
      // timing as a snapshot variable.
      await page.emulateMedia({ reducedMotion: "reduce" })
      await page.setViewportSize({ width: vp.width, height: vp.height })
      await page.goto(STORY)
      await page.getByRole("checkbox", { name: "Checkbox on", exact: true }).waitFor()
      const block = page.getByText("Checkbox style", { exact: true }).locator("xpath=../..")
      await expect(block).toHaveScreenshot(`toggle-checkbox-${vp.name}.png`, {
        maxDiffPixelRatio: 0.005,
        maxDiffPixels: 100,
      })
    })
  }
})
