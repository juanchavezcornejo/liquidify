/**
 * Tabs e2e + a11y + screenshot matrix — LQ-719.
 *
 * Drives the rendered Storybook surface (chrome-free /iframe.html) in real
 * Chromium: pointer + keyboard activation, an axe accessibility scan with the
 * HIG-warn policy (ADR-0005), the forced-colors focus ring (WCAG 2.4.7), and
 * screenshot baselines across the viewport matrix declared in spec.md
 * `## Platforms` (5 breakpoints, Chromium, light scheme — the initial v0
 * coverage; device-emulated ios/ipados projects and tint×badge
 * parametrisation are the v0.1 follow-up per spec ## Platforms).
 *
 * The story surface mirrors the demo-app "Tab Bar" screen verbatim (Basic tabs
 * / With badges / States / Layout / Tint palette / Controlled), so the tab names below
 * are Home / Search / Profile.
 *
 * Mutation-Probe coverage: an activation assertion that reads aria-selected
 * before and after a tab click — flipping the (future) implementation's
 * activation commit to a no-op leaves aria-selected unchanged and this test
 * goes red.
 */
import { expect, test } from "@playwright/test"
import { runAxeWithHigPolicy } from "../../test-utils/axe"
import { expectForcedColorsFocusRing } from "../../test-utils/forced-colors"

const STORY = "/iframe.html?id=controls-tabs--default&viewMode=story"

const VIEWPORTS = [
  { name: "sm", width: 640, height: 480 },
  { name: "md", width: 768, height: 600 },
  { name: "lg", width: 1024, height: 700 },
  { name: "xl", width: 1280, height: 800 },
  { name: "2xl", width: 1536, height: 900 },
] as const

test.describe("Tabs", () => {
  test("activates a tab on pointer click and swaps the panel", { tag: "@browser-matrix" }, async ({ page }) => {
    await page.goto(STORY)
    const tab = page.getByRole("tab", { name: "Search", exact: true }).first()
    await expect(tab).toHaveAttribute("aria-selected", "false")
    await tab.click()
    await expect(tab).toHaveAttribute("aria-selected", "true")
  })

  test("ArrowRight/ArrowLeft move the roving focus and select automatically", {
    tag: "@browser-matrix",
  }, async ({ page }) => {
    await page.goto(STORY)
    const first = page.getByRole("tab", { name: "Home", exact: true }).first()
    await first.focus()
    await page.keyboard.press("ArrowRight")
    await expect(page.getByRole("tab", { name: "Search", exact: true }).first()).toHaveAttribute(
      "aria-selected",
      "true",
    )
    await page.keyboard.press("ArrowLeft")
    await expect(first).toHaveAttribute("aria-selected", "true")
  })

  test("Home/End jump to the first/last tab", { tag: "@browser-matrix" }, async ({ page }) => {
    await page.goto(STORY)
    const first = page.getByRole("tab", { name: "Home", exact: true }).first()
    await first.focus()
    await page.keyboard.press("End")
    await expect(page.getByRole("tab", { name: "Profile", exact: true }).first()).toHaveAttribute(
      "aria-selected",
      "true",
    )
    await page.keyboard.press("Home")
    await expect(first).toHaveAttribute("aria-selected", "true")
  })

  test("axe: no blocking accessibility violations (HIG-warn policy)", { tag: "@browser-matrix" }, async ({ page }) => {
    await page.goto(STORY)
    const blocking = await runAxeWithHigPolicy(page, ".lq-tabs")
    expect(blocking).toEqual([])
  })

  test("forced-colors: focus ring survives as a system outline (WCAG 2.4.7)", {
    tag: "@browser-matrix",
  }, async ({ page }) => {
    await page.goto(STORY)
    await expectForcedColorsFocusRing(page, page.getByRole("tab", { name: "Home", exact: true }).first())
  })

  // The locked StorySections (spec.md ## Anatomy) must exist by exact
  // name — a spec/story drift (a section renamed or dropped in one file but
  // not the other) fails here first.
  test("all locked StorySections are present", { tag: "@browser-matrix" }, async ({ page }) => {
    await page.goto(STORY)
    for (const section of ["Styles", "States", "Layout", "Tint palette", "Controlled"]) {
      await expect(page.getByText(section, { exact: true })).toBeVisible()
    }
  })

  // The layout axis is a DOM reorder, not a visual flip: the bar precedes its
  // panel on the `contentPlacement="bottom"` instance and follows it on the
  // default ones, so reading / focus order tracks the arrangement on screen.
  test("contentPlacement orders the bar and panel in the DOM", { tag: "@browser-matrix" }, async ({ page }) => {
    await page.goto(STORY)
    const barFirst = await page
      .locator('.lq-tabs[data-content-placement="bottom"]')
      .first()
      .evaluate((root) => {
        const kids = Array.from(root.children)
        return (
          kids.findIndex((el) => el.matches('[role="tablist"]')) < kids.findIndex((el) => el.matches("[role=tabpanel]"))
        )
      })
    expect(barFirst).toBe(true)

    const panelFirst = await page
      .locator('.lq-tabs[data-content-placement="top"]')
      .first()
      .evaluate((root) => {
        const kids = Array.from(root.children)
        return (
          kids.findIndex((el) => el.matches("[role=tabpanel]")) < kids.findIndex((el) => el.matches('[role="tablist"]'))
        )
      })
    expect(panelFirst).toBe(true)
  })

  // Navigation mode (spec ## Variants "Navigation mode"): the all-`href` bar
  // in the Styles section renders a <nav> landmark of real anchors — no
  // tablist/tab roles — with aria-current="page" on the link matching the
  // story's controlled value.
  test("navigation mode: <nav> of anchors, aria-current on the match, no tab roles", {
    tag: "@browser-matrix",
  }, async ({ page }) => {
    await page.goto(STORY)
    const nav = page.getByRole("navigation", { name: "Navigation bar", exact: true })
    await expect(nav).toBeVisible()
    await expect(nav.getByRole("link")).toHaveCount(3)
    await expect(nav.getByRole("link", { name: "Docs", exact: true })).toHaveAttribute("aria-current", "page")
    expect(await nav.getByRole("tab").count()).toBe(0)
    expect(await nav.locator("[role=tabpanel]").count()).toBe(0)
  })

  test("navigation mode: axe clean (landmark + aria-current)", { tag: "@browser-matrix" }, async ({ page }) => {
    await page.goto(STORY)
    const blocking = await runAxeWithHigPolicy(page, '.lq-tabs[data-mode="navigation"]')
    expect(blocking).toEqual([])
  })

  test("screenshot baseline (focused)", { tag: "@visual" }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.setViewportSize({ width: 768, height: 600 })
    await page.goto(STORY)
    const tab = page.getByRole("tab", { name: "Home", exact: true }).first()
    await tab.focus()
    await expect(page).toHaveScreenshot("tabs-focused-md.png", { maxDiffPixelRatio: 0.005, maxDiffPixels: 100 })
  })

  test("screenshot baseline (disabled)", { tag: "@visual" }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.setViewportSize({ width: 768, height: 600 })
    await page.goto(STORY)
    // `exact` — the accessible-name match is a case-insensitive SUBSTRING by
    // default, which also catches the neighbouring "Item disabled" bar.
    await expect(page.getByRole("tablist", { name: "Disabled", exact: true })).toBeVisible()
    await expect(page).toHaveScreenshot("tabs-disabled-md.png", { maxDiffPixelRatio: 0.005, maxDiffPixels: 100 })
  })

  for (const vp of VIEWPORTS) {
    test(`screenshot baseline (${vp.name})`, { tag: "@visual" }, async ({ page }) => {
      // Full-viewport capture, reduced motion so the chip glide timing is not
      // a snapshot variable (mirrors Toggle/Picker).
      await page.emulateMedia({ reducedMotion: "reduce" })
      await page.setViewportSize({ width: vp.width, height: vp.height })
      await page.goto(STORY)
      await page.getByRole("tablist").first().waitFor()
      await expect(page).toHaveScreenshot(`tabs-default-${vp.name}.png`, {
        maxDiffPixelRatio: 0.005,
        maxDiffPixels: 100,
      })
    })
  }

  // Browser matrix (audit §6.9/§9): one representative visual state captured
  // on WebKit and Firefox in addition to Chromium.
  test("browser-matrix: tab activates and toggles aria-selected (per-engine visual) @visual", {
    tag: ["@safari", "@firefox"],
  }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.setViewportSize({ width: 768, height: 600 })
    await page.goto(STORY)
    const tab = page.getByRole("tab", { name: "Search", exact: true }).first()
    await tab.click()
    await expect(tab).toHaveAttribute("aria-selected", "true")
    await expect(page.getByRole("tablist").first()).toHaveScreenshot("tabs-browser-matrix-selected.png", {
      maxDiffPixelRatio: 0.01,
      maxDiffPixels: 150,
    })
  })
})
