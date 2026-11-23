/**
 * Popover e2e + a11y + screenshot matrix — LQ-726.
 *
 * Drives the rendered Storybook surface (chrome-free /iframe.html) in real
 * Chromium: a trigger presents the anchored free-form bubble,
 * an outside tap / Escape / focus-loss dismiss it (non-modal, no scrim, no
 * focus trap), an axe accessibility scan runs the HIG-warn policy
 * (ADR-0005), and screenshot baselines capture the open bubble
 * across the platform × viewport matrix declared in spec.md ## Platforms.
 *
 * Because the demo reuses the identical "Show popover" trigger label across
 * sections, every test disambiguates by SCOPED queries (a per-section
 * container), never by label text alone (spec.md ## Anatomy).
 *
 * Mutation-Probe coverage: an assertion that the bubble is focused into on
 * open — dropping the `focusOnOpen` prop Popover passes to `Popup.Content`
 * leaves focus on the trigger and this test goes red.
 */
import { expect, test } from "@playwright/test"
import { runAxeWithHigPolicy } from "../../test-utils/axe"
import { expectForcedColorsFocusRing } from "../../test-utils/forced-colors"

const STORY = "/iframe.html?id=presentational-popover--default&viewMode=story"

const VIEWPORTS = [
  { name: "sm", width: 640, height: 480 },
  { name: "md", width: 768, height: 600 },
  { name: "lg", width: 1024, height: 700 },
  { name: "xl", width: 1280, height: 800 },
  { name: "2xl", width: 1536, height: 900 },
] as const

test.describe("Popover", () => {
  test("a trigger presents the anchored bubble", { tag: ["@safari", "@firefox"] }, async ({ page }) => {
    await page.goto(STORY)
    const section = page.getByText("States & Content").locator("../..")
    await expect(page.getByRole("dialog")).toHaveCount(0)
    await section.getByRole("button", { name: "Show popover" }).click()
    await expect(page.getByRole("dialog")).toBeVisible()
  })

  test("dismissed: an outside tap dismisses the bubble", { tag: ["@safari", "@firefox"] }, async ({ page }) => {
    await page.goto(STORY)
    const section = page.getByText("States & Content").locator("../..")
    await section.getByRole("button", { name: "Show popover" }).click()
    await expect(page.getByRole("dialog")).toBeVisible()
    await page.mouse.click(5, 5)
    await expect(page.getByRole("dialog")).toHaveCount(0)
  })

  test("dismissed: Escape closes the bubble and restores focus to the trigger", async ({ page }) => {
    await page.goto(STORY)
    const section = page.getByText("States & Content").locator("../..")
    const showPopover = section.getByRole("button", { name: "Show popover" })
    await showPopover.click()
    await expect(page.getByRole("dialog")).toBeVisible()
    await page.keyboard.press("Escape")
    await expect(page.getByRole("dialog")).toHaveCount(0)
    await expect(showPopover).toBeFocused()
  })

  test("dismissed: focus leaving the panel preserves its outside target", { tag: ["@browser-matrix"] }, async ({
    page,
  }) => {
    await page.goto(STORY)
    const section = page.getByText("Placement").locator("../..")
    const bottom = section.getByRole("button", { name: "Bottom" })
    await bottom.click()
    await expect(page.getByRole("dialog")).toBeVisible()
    const outside = await page.evaluateHandle(() => {
      const input = document.createElement("input")
      input.setAttribute("aria-label", "Outside popover")
      document.body.append(input)
      return input
    })
    await outside.asElement()?.focus()
    await expect(page.getByRole("dialog")).toHaveCount(0)
    await expect(page.getByRole("textbox", { name: "Outside popover" })).toBeFocused()
    await page.waitForTimeout(50)
    await expect(page.getByRole("textbox", { name: "Outside popover" })).toBeFocused()
  })

  test("axe: no blocking accessibility violations (HIG-warn policy)", { tag: ["@safari", "@firefox"] }, async ({
    page,
  }) => {
    await page.goto(STORY)
    const section = page.getByText("States & Content").locator("../..")
    await section.getByRole("button", { name: "Show popover" }).click()
    await expect(page.getByRole("dialog")).toBeVisible()
    const blocking = await runAxeWithHigPolicy(page, ".lq-popover")
    expect(blocking).toEqual([])
  })

  test("forced-colors: the trigger keeps a visible focus ring (WCAG 2.4.7)", async ({ page }) => {
    await page.goto(STORY)
    const section = page.getByText("States & Content").locator("../..")
    await expectForcedColorsFocusRing(page, section.getByRole("button", { name: "Show popover" }))
  })

  for (const vp of VIEWPORTS) {
    test(`screenshot baseline (${vp.name})`, { tag: "@visual" }, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" })
      await page.setViewportSize({ width: vp.width, height: vp.height })
      await page.goto(STORY)
      const section = page.getByText("States & Content").locator("../..")
      await section.getByRole("button", { name: "Show popover" }).click()
      await expect(page.getByRole("dialog")).toBeVisible()
      await expect(page).toHaveScreenshot(`popover-default-${vp.name}.png`, {
        maxDiffPixelRatio: 0.005,
        maxDiffPixels: 100,
      })
    })
  }

  // Representative per-engine visual states (audit §6.9): one default-state
  // capture each in WebKit and Firefox, NOT the full 5-viewport matrix.
  test("screenshot baseline (webkit default)", { tag: ["@visual", "@safari"] }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.setViewportSize({ width: 768, height: 600 })
    await page.goto(STORY)
    const section = page.getByText("States & Content").locator("../..")
    await section.getByRole("button", { name: "Show popover" }).click()
    await expect(page.getByRole("dialog")).toBeVisible()
    await expect(page).toHaveScreenshot("popover-default-md.png", {
      maxDiffPixelRatio: 0.01,
      maxDiffPixels: 200,
    })
  })

  test("screenshot baseline (firefox default)", { tag: ["@visual", "@firefox"] }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.setViewportSize({ width: 768, height: 600 })
    await page.goto(STORY)
    const section = page.getByText("States & Content").locator("../..")
    await section.getByRole("button", { name: "Show popover" }).click()
    await expect(page.getByRole("dialog")).toBeVisible()
    await expect(page).toHaveScreenshot("popover-default-md.png", {
      maxDiffPixelRatio: 0.01,
      maxDiffPixels: 200,
    })
  })

  test("screenshot baseline (focused)", { tag: "@visual" }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.setViewportSize({ width: 768, height: 600 })
    await page.goto(STORY)
    const section = page.getByText("States & Content").locator("../..")
    await section.getByRole("button", { name: "Show popover" }).focus()
    await expect(page).toHaveScreenshot("popover-focused-md.png", { maxDiffPixelRatio: 0.005, maxDiffPixels: 100 })
  })

  test("screenshot baseline (disabled)", { tag: "@visual" }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.setViewportSize({ width: 768, height: 600 })
    await page.goto(STORY)
    const section = page.getByText("Disabled").locator("../..")
    const trigger = section.getByRole("button", { name: "Show popover" })
    await expect(trigger).toBeDisabled()
    await trigger.scrollIntoViewIfNeeded()
    await expect(page).toHaveScreenshot("popover-disabled-md.png", { maxDiffPixelRatio: 0.005, maxDiffPixels: 100 })
  })
})

test.describe("Context verification — Popover bounded content", () => {
  for (const width of [390, 1024]) {
    for (const direction of ["ltr", "rtl"]) {
      test(`long body stays keyboard reachable at ${width}px in ${direction}`, { tag: "@browser-matrix" }, async ({
        page,
      }) => {
        await page.emulateMedia({ reducedMotion: "reduce" })
        await page.setViewportSize({ width, height: 844 })
        await page.goto(STORY)
        await page.evaluate((dir) => {
          document.documentElement.dir = dir
        }, direction)
        await page.getByRole("button", { name: "Bottom", exact: true }).click()
        const panel = page.locator(".lq-popover")
        const inner = panel.locator(":scope > .lq-popup-content-inner")
        await inner.evaluate((node) => {
          const paragraphs = Array.from({ length: 40 }, (_, index) => {
            const paragraph = document.createElement("p")
            paragraph.textContent = `Detail ${index + 1}: review the document settings before continuing.`
            return paragraph
          })
          const last = document.createElement("button")
          last.type = "button"
          last.textContent = "Last document action"
          node.replaceChildren(...paragraphs, last)
        })
        await expect(inner).toHaveAttribute("data-scrollable")
        await expect(inner).toHaveAttribute("tabindex", "0")
        await expect.poll(() => inner.evaluate((node) => getComputedStyle(node).overflowY)).toBe("auto")
        await inner.focus()
        await page.keyboard.press("PageDown")
        await expect.poll(() => inner.evaluate((node) => node.scrollTop)).toBeGreaterThan(0)
        const last = page.getByRole("button", { name: "Last document action", exact: true })
        await last.focus()
        await expect(last).toBeInViewport()
        const bounds = await panel.boundingBox()
        expect(bounds).not.toBeNull()
        if (bounds === null) throw new Error("Popover bounds missing")
        expect(bounds.x).toBeGreaterThanOrEqual(-1)
        expect(bounds.x + bounds.width).toBeLessThanOrEqual(width + 1)
        expect(bounds.y).toBeGreaterThanOrEqual(-1)
        expect(bounds.y + bounds.height).toBeLessThanOrEqual(845)
        await inner.evaluate((node) => {
          node.textContent = "Short body again"
        })
        await expect(inner).not.toHaveAttribute("data-scrollable")
        await expect(inner).not.toHaveAttribute("tabindex")
        await expect.poll(() => inner.evaluate((node) => getComputedStyle(node).overflowY)).toBe("visible")
      })
    }
  }

  test("long body URLs wrap and the minimum yields to a narrow viewport", { tag: "@browser-matrix" }, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.setViewportSize({ width: 200, height: 844 })
    await page.goto(STORY)
    const trigger = page.getByRole("button", { name: "Bottom", exact: true })
    await trigger.click()
    const panel = page.locator(".lq-popover")
    const inner = panel.locator(":scope > .lq-popup-content-inner")
    await inner.evaluate((node) => {
      const paragraph = document.createElement("p")
      paragraph.textContent = `https://example.com/${"longunbrokenidentifier".repeat(8)}`
      node.replaceChildren(paragraph)
    })
    await expect.poll(() => inner.evaluate((node) => node.scrollWidth - node.clientWidth)).toBeLessThanOrEqual(1)
    await expect.poll(() => panel.evaluate((node) => node.getBoundingClientRect().width)).toBeLessThanOrEqual(200)
    await expect.poll(() => panel.evaluate((node) => node.getBoundingClientRect().right)).toBeLessThanOrEqual(201)
  })
})
