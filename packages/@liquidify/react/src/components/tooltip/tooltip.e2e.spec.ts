/**
 * Tooltip e2e + a11y + screenshot matrix — LQ-749.
 *
 * Drives the rendered Storybook surface (chrome-free /iframe.html) in real
 * Chromium: the focus path shows/hides the glass label deterministically
 * (pointer-independent — hover timing is covered at unit tier with fake
 * timers), `Escape` dismisses without moving focus, an axe accessibility
 * scan runs the HIG-warn policy (ADR-0005), and screenshot baselines capture
 * the shown tooltip (label + caret, light + dark) across the 5 viewport
 * widths declared in spec.md ## Platforms.
 *
 * Panel queries are anchored through the trigger's `aria-describedby` id:
 * the `role="tooltip"` panel is PORTALLED to `<body>` (shared Popup), so it
 * is never a DOM descendant of the story section that hosts its trigger —
 * section-scoped role queries can never match it. Triggers themselves stay
 * disambiguated by scoped `data-testid` containers, never by label text.
 *
 * Mutation-Probe coverage: an assertion that the panel is gone after Escape —
 * dropping Tooltip's `onOpenChange(false)` dismissal wiring leaves the panel
 * mounted and the test goes red.
 */
import { expect, type Locator, type Page, test } from "@playwright/test"
import { runAxeWithHigPolicy } from "../../test-utils/axe"
import { expectForcedColorsFocusRing } from "../../test-utils/forced-colors"

const STORY = "/iframe.html?id=presentational-tooltip--default&viewMode=story"

const VIEWPORTS = [
  { name: "sm", width: 640, height: 480 },
  { name: "md", width: 768, height: 600 },
  { name: "lg", width: 1024, height: 700 },
  { name: "xl", width: 1280, height: 800 },
  { name: "2xl", width: 1536, height: 900 },
] as const

/**
 * Focus the trigger and return the portalled panel it now describes itself
 * with. Retries the focus: on a freshly-loaded static Storybook page the
 * first focus can land before React hydration attaches the show listener.
 */
const focusForPanel = async (page: Page, trigger: Locator): Promise<Locator> => {
  await expect(async () => {
    // Reset first: focus() on an already-focused element fires no event, so
    // a retry after a pre-hydration focus would otherwise be a no-op.
    await trigger.blur()
    await trigger.focus()
    await expect(trigger).toHaveAttribute("aria-describedby", /./, { timeout: 500 })
  }).toPass({ timeout: 10_000 })
  const describedBy = await trigger.getAttribute("aria-describedby")
  return page.locator(`[id="${describedBy}"]`)
}

test.describe("Tooltip", () => {
  test("hidden by default: no describedby, no panel, until the trigger is focused", {
    tag: ["@safari", "@firefox"],
  }, async ({ page }) => {
    await page.goto(STORY)
    const trigger = page.getByTestId("hidden-section").getByRole("button", { name: "Hover me" })
    await expect(trigger).not.toHaveAttribute("aria-describedby")
    const panel = await focusForPanel(page, trigger)
    await expect(panel).toBeVisible()
    await expect(panel).toHaveRole("tooltip")
  })

  test("focus shows the label immediately and links it via aria-describedby", {
    tag: ["@safari", "@firefox"],
  }, async ({ page }) => {
    await page.goto(STORY)
    const trigger = page.getByTestId("hidden-section").getByRole("button", { name: "Hover me" })
    const panel = await focusForPanel(page, trigger)
    await expect(panel).toBeVisible()
    await expect(panel).toHaveRole("tooltip")
    const describedBy = await trigger.getAttribute("aria-describedby")
    const panelId = await panel.getAttribute("id")
    expect(describedBy).toBe(panelId)
  })

  test("the trigger never carries aria-haspopup / aria-expanded / aria-controls", {
    tag: ["@safari", "@firefox"],
  }, async ({ page }) => {
    await page.goto(STORY)
    const trigger = page.getByTestId("shown-section").getByRole("button", { name: "Info" })
    await expect(trigger).not.toHaveAttribute("aria-haspopup")
    await expect(trigger).not.toHaveAttribute("aria-expanded")
    await expect(trigger).not.toHaveAttribute("aria-controls")
  })

  test("dismissed: Escape hides the label without moving focus off the trigger", {
    tag: ["@safari", "@firefox"],
  }, async ({ page }) => {
    await page.goto(STORY)
    const trigger = page.getByTestId("hidden-section").getByRole("button", { name: "Hover me" })
    const panel = await focusForPanel(page, trigger)
    await expect(panel).toBeVisible()
    await page.keyboard.press("Escape")
    await expect(panel).toHaveCount(0)
    await expect(trigger).toBeFocused()
  })

  test("blur (focus-out) hides the label", { tag: ["@safari", "@firefox"] }, async ({ page }) => {
    await page.goto(STORY)
    const trigger = page.getByTestId("hidden-section").getByRole("button", { name: "Hover me" })
    const panel = await focusForPanel(page, trigger)
    await expect(panel).toBeVisible()
    await page.keyboard.press("Tab")
    await expect(panel).toHaveCount(0)
    await expect(trigger).not.toHaveAttribute("aria-describedby")
  })

  test("forced-colors: the trigger keeps a visible focus ring (WCAG 2.4.7)", async ({ page }) => {
    await page.goto(STORY)
    // The tooltip panel itself is never focusable (role=tooltip, no tab
    // stop) — the A17 contract lives on the TRIGGER, which must keep a
    // visible ring while the label is shown under forced colors.
    const trigger = page.getByTestId("hidden-section").getByRole("button", { name: "Hover me" })
    await expectForcedColorsFocusRing(page, trigger)
  })

  test("axe: the shown tooltip passes the HIG-warn accessibility policy", async ({ page }) => {
    await page.goto(STORY)
    // The defaultOpen tooltip in the shown section; the panel lives in the
    // body portal, so the scan targets the panel selector (Popover precedent).
    await expect(page.locator(".lq-tooltip").first()).toBeVisible()
    const blocking = await runAxeWithHigPolicy(page, ".lq-tooltip")
    expect(blocking).toEqual([])
  })

  for (const viewport of VIEWPORTS) {
    test(`shown tooltip (label + caret) renders at ${viewport.name} — light`, async ({ page }) => {
      await page.setViewportSize({ width: viewport.width, height: viewport.height })
      await page.goto(STORY)
      // Screenshot the portalled panel itself — the shown-section testid
      // wraps only the trigger row, so a section capture crops the label out.
      const panel = page.locator(".lq-tooltip").first()
      await expect(panel).toBeVisible()
      await expect(panel).toHaveScreenshot(`tooltip-shown-${viewport.name}-light.png`, {
        maxDiffPixelRatio: 0.005,
        maxDiffPixels: 100,
      })
    })

    test(`shown tooltip (label + caret) renders at ${viewport.name} — dark`, async ({ page }) => {
      await page.setViewportSize({ width: viewport.width, height: viewport.height })
      await page.goto(`${STORY}&globals=labTheme:dark`)
      const panel = page.locator(".lq-tooltip").first()
      await expect(panel).toBeVisible()
      await expect(panel).toHaveScreenshot(`tooltip-shown-${viewport.name}-dark.png`, {
        maxDiffPixelRatio: 0.005,
        maxDiffPixels: 100,
      })
    })
  }

  test("screenshot baseline (focused)", { tag: "@visual" }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.setViewportSize({ width: 768, height: 600 })
    await page.goto(STORY)
    const trigger = page.getByTestId("hidden-section").getByRole("button", { name: "Hover me" })
    await focusForPanel(page, trigger)
    await expect(page).toHaveScreenshot("tooltip-focused-md.png", { maxDiffPixelRatio: 0.005, maxDiffPixels: 100 })
  })

  test("screenshot baseline (disabled)", { tag: "@visual" }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.setViewportSize({ width: 768, height: 600 })
    await page.goto(STORY)
    const trigger = page.getByTestId("disabled-section").getByRole("button", { name: "Hover me" })
    await expect(trigger).toBeDisabled()
    await trigger.scrollIntoViewIfNeeded()
    await expect(page).toHaveScreenshot("tooltip-disabled-md.png", { maxDiffPixelRatio: 0.005, maxDiffPixels: 100 })
  })
})
