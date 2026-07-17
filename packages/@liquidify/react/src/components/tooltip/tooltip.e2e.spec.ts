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
 * Triggers are disambiguated by scoped `data-testid` containers, never by
 * label text (multiple sections reuse similar trigger labels).
 *
 * Mutation-Probe coverage: an assertion that the panel is gone after Escape —
 * dropping Tooltip's `onOpenChange(false)` dismissal wiring leaves the panel
 * mounted and the test goes red.
 */
import { expect, test } from "@playwright/test"
import { runAxeWithHigPolicy } from "../../test-utils/axe"

const STORY = "/iframe.html?id=presentational-tooltip--default&viewMode=story"

const VIEWPORTS = [
  { name: "sm", width: 640, height: 480 },
  { name: "md", width: 768, height: 600 },
  { name: "lg", width: 1024, height: 700 },
  { name: "xl", width: 1280, height: 800 },
  { name: "2xl", width: 1536, height: 900 },
] as const

test.describe("Tooltip", () => {
  test("hidden by default: no tooltip role until the trigger is focused", { tag: ["@safari", "@firefox"] }, async ({
    page,
  }) => {
    await page.goto(STORY)
    const section = page.getByTestId("hidden-section")
    await expect(section.getByRole("tooltip")).toHaveCount(0)
    await section.getByRole("button", { name: "Hover me" }).focus()
    await expect(section.getByRole("tooltip")).toBeVisible()
  })

  test("focus shows the label immediately and links it via aria-describedby", {
    tag: ["@safari", "@firefox"],
  }, async ({ page }) => {
    await page.goto(STORY)
    const section = page.getByTestId("hidden-section")
    const trigger = section.getByRole("button", { name: "Hover me" })
    await trigger.focus()
    const panel = section.getByRole("tooltip")
    await expect(panel).toBeVisible()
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
    const section = page.getByTestId("hidden-section")
    const trigger = section.getByRole("button", { name: "Hover me" })
    await trigger.focus()
    await expect(section.getByRole("tooltip")).toBeVisible()
    await page.keyboard.press("Escape")
    await expect(section.getByRole("tooltip")).toHaveCount(0)
    await expect(trigger).toBeFocused()
  })

  test("blur (focus-out) hides the label", { tag: ["@safari", "@firefox"] }, async ({ page }) => {
    await page.goto(STORY)
    const section = page.getByTestId("hidden-section")
    const trigger = section.getByRole("button", { name: "Hover me" })
    await trigger.focus()
    await expect(section.getByRole("tooltip")).toBeVisible()
    await page.keyboard.press("Tab")
    await expect(section.getByRole("tooltip")).toHaveCount(0)
  })

  test("axe: the shown tooltip passes the HIG-warn accessibility policy", async ({ page }) => {
    await page.goto(STORY)
    const section = page.getByTestId("shown-section")
    await expect(section.getByRole("tooltip")).toBeVisible()
    const blocking = await runAxeWithHigPolicy(page, '[data-testid="shown-section"]')
    expect(blocking).toEqual([])
  })

  for (const viewport of VIEWPORTS) {
    test(`shown tooltip (label + caret) renders at ${viewport.name} — light`, async ({ page }) => {
      await page.setViewportSize({ width: viewport.width, height: viewport.height })
      await page.goto(STORY)
      const section = page.getByTestId("shown-section")
      await expect(section.getByRole("tooltip")).toBeVisible()
      await expect(section).toHaveScreenshot(`tooltip-shown-${viewport.name}-light.png`, {
        maxDiffPixelRatio: 0.005,
        maxDiffPixels: 100,
      })
    })

    test(`shown tooltip (label + caret) renders at ${viewport.name} — dark`, async ({ page }) => {
      await page.setViewportSize({ width: viewport.width, height: viewport.height })
      await page.goto(`${STORY}&globals=theme:dark`)
      const section = page.getByTestId("shown-section")
      await expect(section.getByRole("tooltip")).toBeVisible()
      await expect(section).toHaveScreenshot(`tooltip-shown-${viewport.name}-dark.png`, {
        maxDiffPixelRatio: 0.005,
        maxDiffPixels: 100,
      })
    })
  }
})
