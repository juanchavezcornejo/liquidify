/**
 * Picker e2e + a11y + screenshot matrix — LQ-716.
 *
 * Drives the rendered Storybook surface (chrome-free /iframe.html): keyboard
 * navigation (menu open/close/select, inline ArrowDown), an axe accessibility
 * scan with the HIG-warn policy (ADR-0005 downgrades color-contrast on the
 * neutral pairings to a warning), and screenshot baselines across the
 * platform × viewport matrix declared in spec.md ## Platforms. Baselines
 * land under tests/__screenshots__/ (playwright.config snapshotPathTemplate,
 * keyed by `{projectName}` so Chromium/WebKit/Firefox never collide).
 *
 * Browser matrix (audit §6.9/§9): every behavioral test below carries
 * `@safari` + `@firefox` so it also runs under the `visual-webkit` /
 * `visual-firefox` Playwright projects (playwright.config `grep`), in
 * addition to the ungrepped `visual` (Chromium) project which always runs
 * everything. The Chromium `@visual` screenshot matrix is untouched — a
 * single representative `@visual` case is duplicated per non-Chromium engine
 * (`screenshot baseline — menu rest, webkit` / `, firefox`) so each engine
 * gets its own reviewed baseline under its own `{projectName}` directory
 * (tests/__screenshots__/.../visual-webkit/, .../visual-firefox/) without
 * regenerating the Chromium PNGs. WebKit/Firefox glass renders without the
 * SVG-filter-in-backdrop by design (LQ-70B grandfather) — the two committed
 * baselines here are a first capture pending human pixel review, not yet a
 * pre-push gate (visual_regression.py GATE_PROJECTS stays chromium-only).
 *
 * Mutation-Probe coverage: a menu-open assertion that reads aria-expanded
 * before and after clicking the trigger — removing the open handler leaves
 * aria-expanded unchanged and the test goes red.
 */
import { expect, test } from "@playwright/test"
import { runAxeWithHigPolicy } from "../../test-utils/axe"
import { expectForcedColorsFocusRing } from "../../test-utils/forced-colors"

const STORY = "/iframe.html?id=controls-picker--default&viewMode=story"
const fallbackStories = {
  menu: "focus-fallback",
  segmented: "focus-fallback-segmented",
  radioGroup: "focus-fallback-radio-group",
  wheel: "focus-fallback-wheel",
} as const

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

test.describe("Picker", () => {
  for (const variant of ["menu", "segmented", "radioGroup", "wheel"] as const) {
    test(`${variant}: disabled selection keeps an enabled keyboard entry without changing the value (C-006)`, {
      tag: "@browser-matrix",
    }, async ({ page }) => {
      await page.goto(`/iframe.html?id=controls-picker--${fallbackStories[variant]}&viewMode=story`)
      await expect(page.getByText("requests: none")).toBeVisible()
      await page.keyboard.press("Tab")
      if (variant === "menu") {
        await expect(page.getByRole("button", { name: "Fallback choice" })).toBeFocused()
        await page.keyboard.press("ArrowDown")
        await expect(page.getByRole("option", { name: "One" })).toBeFocused()
        await expect(page.getByRole("option", { name: "Two" })).toHaveAttribute("aria-selected", "true")
        await expect(page.getByText("requests: none")).toBeVisible()
        await page.keyboard.press("ArrowDown")
        await page.keyboard.press("Enter")
      } else if (variant === "wheel") {
        const wheel = page.getByRole("listbox", { name: "Fallback choice" })
        await expect(wheel).toBeFocused()
        await expect(wheel).toHaveAttribute(
          "aria-activedescendant",
          (await page.getByRole("option", { name: "One" }).getAttribute("id")) ?? "",
        )
        await expect(page.getByRole("option", { name: "Two" })).toHaveAttribute("aria-selected", "true")
        await page.keyboard.press("ArrowDown")
      } else {
        const group = page.getByRole("radiogroup", { name: "Fallback choice" })
        await expect(group.getByRole("radio", { name: "One" })).toBeFocused()
        await expect(group.getByRole("radio", { name: "Two" })).toBeChecked()
        await page.keyboard.press("ArrowDown")
        await expect(group.getByRole("radio", { name: "Three" })).toBeFocused()
        await expect(group.getByRole("radio", { name: "Two" })).toBeChecked()
      }
      await expect(page.getByText("requests: three", { exact: true })).toBeVisible()
    })
  }

  test("menu trigger opens and closes the listbox", { tag: CROSS_ENGINE }, async ({ page }) => {
    await page.goto(STORY)
    const trigger = page.getByRole("button", { name: "Choice" }).first()
    await expect(trigger).toHaveAttribute("aria-expanded", "false")
    await trigger.click()
    await expect(trigger).toHaveAttribute("aria-expanded", "true")
    const listbox = page.getByRole("listbox").first()
    await expect(listbox).toBeVisible()
    await page.keyboard.press("Escape")
    await expect(trigger).toHaveAttribute("aria-expanded", "false")
  })

  test("menu: selecting an option closes the popover", { tag: CROSS_ENGINE }, async ({ page }) => {
    await page.goto(STORY)
    const trigger = page.getByRole("button", { name: "Choice" }).first()
    await trigger.click()
    await page.getByRole("option", { name: "Three" }).first().click()
    await expect(trigger).toHaveAttribute("aria-expanded", "false")
    await expect(trigger).toHaveAttribute("data-value", "three")
  })

  test("axe: no blocking accessibility violations (HIG-warn policy)", { tag: CROSS_ENGINE }, async ({ page }) => {
    await page.goto(STORY)
    const blocking = await runAxeWithHigPolicy(page, ".lq-picker")
    expect(blocking).toEqual([])
  })

  test("forced-colors: focus ring survives as a system outline (WCAG 2.4.7)", { tag: CROSS_ENGINE }, async ({
    page,
  }) => {
    await page.goto(STORY)
    await expectForcedColorsFocusRing(page, page.getByRole("button", { name: "Choice" }).first())
  })

  for (const vp of VIEWPORTS) {
    test(`screenshot baseline — menu rest (${vp.name})`, { tag: "@visual" }, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" })
      await page.setViewportSize({ width: vp.width, height: vp.height })
      await page.goto(STORY)
      await page.getByRole("button", { name: "Choice" }).first().waitFor()
      await expect(page).toHaveScreenshot(`picker-default-${vp.name}.png`, {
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
  test("screenshot baseline — menu rest, webkit", { tag: ["@visual", "@safari"] }, async ({ page }, testInfo) => {
    // The `visual` (Chromium) project has no grep — it runs every test,
    // including this one. Skip there: this baseline is keyed to WebKit's
    // render and only makes sense under `visual-webkit`.
    test.skip(testInfo.project.name !== "visual-webkit", "WebKit-only baseline")
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.setViewportSize({ width: 768, height: 600 })
    await page.goto(STORY)
    await page.getByRole("button", { name: "Choice" }).first().waitFor()
    await expect(page).toHaveScreenshot("picker-default-webkit-md.png", {
      maxDiffPixelRatio: 0.005,
      maxDiffPixels: 50,
    })
  })

  test("screenshot baseline — menu rest, firefox", { tag: ["@visual", "@firefox"] }, async ({ page }, testInfo) => {
    // Same rationale as the WebKit case above, mirrored for `visual-firefox`.
    test.skip(testInfo.project.name !== "visual-firefox", "Firefox-only baseline")
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.setViewportSize({ width: 768, height: 600 })
    await page.goto(STORY)
    await page.getByRole("button", { name: "Choice" }).first().waitFor()
    await expect(page).toHaveScreenshot("picker-default-firefox-md.png", {
      maxDiffPixelRatio: 0.005,
      maxDiffPixels: 50,
    })
  })
})
