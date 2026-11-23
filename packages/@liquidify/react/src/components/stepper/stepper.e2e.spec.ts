/**
 * Stepper e2e + a11y + screenshot matrix — LQ-713.
 *
 * Drives the rendered Storybook surface (chrome-free /iframe.html) in real
 * Chromium: keyboard arrow stepping, button click increment/decrement, an axe
 * accessibility scan with the HIG-warn policy (ADR-0005 downgrades
 * color-contrast to a warning), and screenshot baselines across the platform ×
 * viewport matrix declared in spec.md ## Platforms. Baselines land under
 * tests/__screenshots__/ (playwright.config snapshotPathTemplate).
 *
 * Mutation-Probe coverage: a keyboard step assertion that reads aria-valuenow
 * before and after pressing ArrowUp — dropping the keyboard `onChange` call
 * leaves aria-valuenow unchanged and the test goes red.
 *
 * Browser matrix (audit §6.9/§9): the behavioural + a11y tests carry
 * `@safari`/`@firefox` tags so `visual-webkit`/`visual-firefox`
 * (playwright.config project `grep`) exercise the same
 * keyboard/click/disabled/axe/forced-colors contract on WebKit and Firefox,
 * not just Chromium. The full 5-viewport screenshot matrix stays
 * Chromium-only; one representative per-engine visual state is added
 * instead of regenerating the whole matrix.
 */
import { expect, test } from "@playwright/test"
import { runAxeWithHigPolicy } from "../../test-utils/axe"
import { expectForcedColorsFocusRing } from "../../test-utils/forced-colors"

const STORY = "/iframe.html?id=controls-stepper--default&viewMode=story"

const VIEWPORTS = [
  { name: "sm", width: 640, height: 480 },
  { name: "md", width: 768, height: 600 },
  { name: "lg", width: 1024, height: 700 },
  { name: "xl", width: 1280, height: 800 },
  { name: "2xl", width: 1536, height: 900 },
] as const

test.describe("Stepper", () => {
  test("callback group supports native Tab, Enter, and Space with the capsule focus ring (C-002)", {
    tag: "@browser-matrix",
  }, async ({ page }) => {
    await page.goto("/iframe.html?id=controls-stepper--keyboard-actions&viewMode=story")
    const group = page.getByRole("group", { name: "Actions" })
    await expect(group).toBeVisible()
    await expect(group).not.toHaveAttribute("aria-valuenow")
    await page.keyboard.press("Tab")
    const decrement = group.getByRole("button", { name: "Actions, Decrement" })
    await expect(decrement).toBeFocused()
    await expect(group.locator(".lq-stepper-capsule")).toHaveCSS("outline-style", "solid")
    await expect(decrement).toHaveCSS("outline-style", "none")
    await page.keyboard.press("Enter")
    await expect(page.getByText("increments: 0; decrements: 1")).toBeVisible()
    await page.keyboard.press("Tab")
    await expect(group.getByRole("button", { name: "Actions, Increment" })).toBeFocused()
    await page.keyboard.press("Space")
    await expect(page.getByText("increments: 1; decrements: 1")).toBeVisible()
  })

  test("increments value with ArrowUp keyboard (WAI-ARIA spinbutton pattern)", {
    tag: ["@safari", "@firefox"],
  }, async ({ page }) => {
    await page.goto(STORY)
    const sb = page.getByRole("spinbutton", { name: "Quantity" }).first()
    await sb.focus()
    const before = await sb.getAttribute("aria-valuenow")
    await page.keyboard.press("ArrowUp")
    const after = await sb.getAttribute("aria-valuenow")
    expect(Number(after)).toBe(Number(before) + 1)
  })

  test("decrements value with ArrowDown keyboard", { tag: ["@safari", "@firefox"] }, async ({ page }) => {
    await page.goto(STORY)
    const sb = page.getByRole("spinbutton", { name: "Quantity" }).first()
    await sb.focus()
    const before = await sb.getAttribute("aria-valuenow")
    await page.keyboard.press("ArrowDown")
    const after = await sb.getAttribute("aria-valuenow")
    expect(Number(after)).toBe(Number(before) - 1)
  })

  test("increments value on + button click", { tag: ["@safari", "@firefox"] }, async ({ page }) => {
    await page.goto(STORY)
    const sb = page.getByRole("spinbutton", { name: "Quantity" }).first()
    const before = await sb.getAttribute("aria-valuenow")
    await page.getByRole("button", { name: "Quantity, Increment" }).first().click()
    const after = await sb.getAttribute("aria-valuenow")
    expect(Number(after)).toBe(Number(before) + 1)
  })

  test("decrements value on − button click", { tag: ["@safari", "@firefox"] }, async ({ page }) => {
    await page.goto(STORY)
    const sb = page.getByRole("spinbutton", { name: "Quantity" }).first()
    const before = await sb.getAttribute("aria-valuenow")
    await page.getByRole("button", { name: "Quantity, Decrement" }).first().click()
    const after = await sb.getAttribute("aria-valuenow")
    expect(Number(after)).toBe(Number(before) - 1)
  })

  test("at-min: decrement button is aria-disabled when at lower bound", { tag: ["@safari", "@firefox"] }, async ({
    page,
  }) => {
    await page.goto(STORY)
    // The "At min" stepper is defaultValue=0 = min
    const dec = page.getByRole("button", { name: "At min, Decrement" })
    await expect(dec).toBeDisabled()
  })

  test("at-max: increment button is aria-disabled when at upper bound", { tag: ["@safari", "@firefox"] }, async ({
    page,
  }) => {
    await page.goto(STORY)
    // The "At max" stepper is defaultValue=10 = max
    const inc = page.getByRole("button", { name: "At max, Increment" })
    await expect(inc).toBeDisabled()
  })

  test("axe: no blocking accessibility violations (HIG-warn policy)", { tag: ["@safari", "@firefox"] }, async ({
    page,
  }) => {
    await page.goto(STORY)
    const blocking = await runAxeWithHigPolicy(page, ".lq-stepper")
    expect(blocking).toEqual([])
  })

  test("forced-colors: focus ring survives as a system outline (WCAG 2.4.7)", { tag: ["@safari", "@firefox"] }, async ({
    page,
  }) => {
    await page.goto(STORY)
    // The ring paints on the inner `.lq-stepper-capsule` (styles.css:
    // `.lq-stepper:focus-visible .lq-stepper-capsule`), not on the focused
    // rectangular root — whose own outline is deliberately suppressed.
    await expectForcedColorsFocusRing(
      page,
      page.getByRole("spinbutton", { name: "Quantity" }).first(),
      ".lq-stepper-capsule",
    )
  })

  for (const vp of VIEWPORTS) {
    test(`screenshot baseline (${vp.name})`, { tag: "@visual" }, async ({ page }) => {
      // Full-viewport capture (not element box) to produce 5 visually distinct
      // baselines. Reduced motion removes any animation variable.
      await page.emulateMedia({ reducedMotion: "reduce" })
      await page.setViewportSize({ width: vp.width, height: vp.height })
      await page.goto(STORY)
      // Gate on the page having rendered: wait for the Enabled spinbutton.
      await page.getByRole("spinbutton", { name: "Quantity" }).first().waitFor()
      await expect(page).toHaveScreenshot(`stepper-default-${vp.name}.png`, {
        maxDiffPixelRatio: 0.005,
        maxDiffPixels: 100,
      })
    })
  }

  // Representative per-engine visual states (audit §6.9/§9): one baseline
  // each for WebKit and Firefox in their own `{projectName}`-scoped folder
  // via snapshotPathTemplate — never collides with, and never regenerates,
  // the Chromium `visual` baselines above. Not part of GATE_PROJECTS.
  test("state baseline (WebKit): default rest state", { tag: ["@visual", "@safari"] }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.setViewportSize({ width: 768, height: 600 })
    await page.goto(STORY)
    await page.getByRole("spinbutton", { name: "Quantity" }).first().waitFor()
    await expect(page).toHaveScreenshot("stepper-webkit-md.png", {
      maxDiffPixelRatio: 0.005,
      maxDiffPixels: 100,
    })
  })

  test("state baseline (Firefox): default rest state", { tag: ["@visual", "@firefox"] }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.setViewportSize({ width: 768, height: 600 })
    await page.goto(STORY)
    await page.getByRole("spinbutton", { name: "Quantity" }).first().waitFor()
    await expect(page).toHaveScreenshot("stepper-firefox-md.png", {
      maxDiffPixelRatio: 0.005,
      maxDiffPixels: 100,
    })
  })
})
