/**
 * Menu e2e + a11y + screenshot matrix — LQ-710.
 *
 * Drives the rendered Storybook surface (chrome-free /iframe.html) in real
 * Chromium: trigger open/close, Escape dismiss, an axe accessibility scan
 * with the HIG-warn policy (ADR-0005 downgrades color-contrast on the neutral
 * pairings to a warning), and screenshot baselines across the platform ×
 * viewport matrix declared in spec.md ## Platforms. Baselines land under
 * tests/__screenshots__/ (playwright.config snapshotPathTemplate).
 *
 * Initial Playwright coverage captures the default style="menu" variant
 * (closed/rest, light + dark) across the five viewports on Chromium per
 * scheme; full (style × size × state × platform) matrix coverage is the v0.1
 * follow-up (LQ-tbd).
 *
 * Mutation-Probe coverage: a menu-open assertion that reads aria-expanded
 * before and after clicking the trigger — removing the open handler leaves
 * aria-expanded unchanged and the test goes red.
 */
import { expect, test } from "@playwright/test"
import { runAxeWithHigPolicy } from "../../test-utils/axe"

const STORY = "/iframe.html?id=controls-menu--default&viewMode=story"

const VIEWPORTS = [
  { name: "sm", width: 640, height: 480 },
  { name: "md", width: 768, height: 600 },
  { name: "lg", width: 1024, height: 700 },
  { name: "xl", width: 1280, height: 800 },
  { name: "2xl", width: 1536, height: 900 },
] as const

test.describe("Menu", () => {
  test("trigger opens the menu panel on click", async ({ page }) => {
    await page.goto(STORY)
    const trigger = page.getByRole("button", { name: "Actions" }).first()
    await expect(trigger).toHaveAttribute("aria-expanded", "false")
    await trigger.click()
    await expect(trigger).toHaveAttribute("aria-expanded", "true")
    const menu = page.getByRole("menu").first()
    await expect(menu).toBeVisible()
  })

  test("Escape dismisses the menu", async ({ page }) => {
    await page.goto(STORY)
    const trigger = page.getByRole("button", { name: "Actions" }).first()
    await trigger.click()
    await expect(trigger).toHaveAttribute("aria-expanded", "true")
    await page.keyboard.press("Escape")
    await expect(trigger).toHaveAttribute("aria-expanded", "false")
  })

  test("selecting an item closes the menu", async ({ page }) => {
    await page.goto(STORY)
    const trigger = page.getByRole("button", { name: "Actions" }).first()
    await trigger.click()
    const menu = page.getByRole("menu").first()
    await expect(menu).toBeVisible()
    await menu.getByRole("menuitem", { name: "Copy" }).first().click()
    await expect(trigger).toHaveAttribute("aria-expanded", "false")
  })

  test("axe: no blocking accessibility violations (HIG-warn policy)", async ({ page }) => {
    await page.goto(STORY)
    const blocking = await runAxeWithHigPolicy(page, "menu")
    expect(blocking).toEqual([])
  })

  for (const vp of VIEWPORTS) {
    test(`screenshot baseline — menu rest (${vp.name})`, { tag: "@visual" }, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" })
      await page.setViewportSize({ width: vp.width, height: vp.height })
      await page.goto(STORY)
      // Wait for the component to settle
      await page.waitForSelector(".lq-menu")
      await expect(page).toHaveScreenshot(`menu-rest-${vp.name}.png`, {
        maxDiffPixelRatio: 0.005,
      })
    })
  }
})
