/**
 * Menu e2e + a11y + screenshot matrix — LQ-722.
 *
 * Drives the rendered Storybook surface (chrome-free /iframe.html) in real
 * Chromium: a plain click opens the anchored panel, item activation and
 * outside-tap/Escape dismiss it, an axe accessibility scan runs the HIG-warn
 * policy (ADR-0005), the forced-colors focus ring is asserted (WCAG 2.4.7),
 * and screenshot baselines capture the basic sectioned menu (light + dark)
 * across the viewport matrix declared in spec.md `## Platforms`, plus the
 * button-style, destructive-item, and nested-submenu states (spec.md
 * acceptance 3).
 *
 * Every test below is RED against the menu.tsx skeleton — it renders only the
 * bare trigger `<button>`, so no `role="menu"` panel, no rows, and no
 * sections/submenu ever appear.
 *
 * Mutation-Probe coverage: an assertion that the panel is gone after pressing
 * an item — dropping the (future) implementation's `setOpen(false)` after
 * `onClick` leaves the menu mounted and this test goes red.
 */
import { expect, test } from "@playwright/test"
import { runAxeWithHigPolicy } from "../../test-utils/axe"
import { expectForcedColorsFocusRing } from "../../test-utils/forced-colors"

const STORY = "/iframe.html?id=controls-menu--default&viewMode=story"

const VIEWPORTS = [
  { name: "sm", width: 640, height: 480 },
  { name: "md", width: 768, height: 600 },
  { name: "lg", width: 1024, height: 700 },
  { name: "xl", width: 1280, height: 800 },
  { name: "2xl", width: 1536, height: 900 },
] as const

test.describe("Menu", () => {
  test("a plain click presents the anchored panel (no scrim)", { tag: "@browser-matrix" }, async ({ page }) => {
    await page.goto(STORY)
    await expect(page.getByRole("menu").first()).toHaveCount(0)
    await page.getByRole("button", { name: "Actions", exact: true }).first().click()
    await expect(page.getByRole("menu").first()).toBeVisible()
    await expect(page.getByRole("menuitem", { name: "Copy" }).first()).toBeVisible()
    await expect(page.locator(".lq-menu-scrim")).toHaveCount(0)
  })

  test("pressing an item dismisses the menu", { tag: "@browser-matrix" }, async ({ page }) => {
    await page.goto(STORY)
    await page.getByRole("button", { name: "Actions", exact: true }).first().click()
    await page.getByRole("menuitem", { name: "Copy" }).first().click()
    await expect(page.getByRole("menu").first()).toHaveCount(0)
  })

  test("an outside tap dismisses the menu", { tag: "@browser-matrix" }, async ({ page }) => {
    await page.goto(STORY)
    await page.getByRole("button", { name: "Actions", exact: true }).first().click()
    await expect(page.getByRole("menu").first()).toBeVisible()
    await page.mouse.click(5, 5)
    await expect(page.getByRole("menu").first()).toHaveCount(0)
  })

  test("Escape dismisses and restores focus to the trigger", { tag: "@browser-matrix" }, async ({ page }) => {
    await page.goto(STORY)
    const trigger = page.getByRole("button", { name: "Actions", exact: true }).first()
    await trigger.click()
    await expect(page.getByRole("menu").first()).toBeVisible()
    await page.keyboard.press("Escape")
    await expect(page.getByRole("menu").first()).toHaveCount(0)
    await expect(trigger).toBeFocused()
  })

  test("ArrowDown on the trigger opens the menu and focuses the first item", {
    tag: "@browser-matrix",
  }, async ({ page }) => {
    await page.goto(STORY)
    const trigger = page.getByRole("button", { name: "Actions", exact: true }).first()
    await trigger.focus()
    await page.keyboard.press("ArrowDown")
    await expect(page.getByRole("menuitem", { name: "Copy" }).first()).toBeFocused()
  })

  test("axe: no blocking accessibility violations (HIG-warn policy)", { tag: "@browser-matrix" }, async ({ page }) => {
    await page.goto(STORY)
    await page.getByRole("button", { name: "Actions", exact: true }).first().click()
    await expect(page.getByRole("menu").first()).toBeVisible()
    const blocking = await runAxeWithHigPolicy(page, ".lq-menu-panel")
    expect(blocking).toEqual([])
  })

  // Chromium-only (not @browser-matrix), matching ContextMenu/ActionSheet/Alert's
  // identical menu-item forced-colors tests: the target is a roving-tabindex
  // menu row reached only by scripted `.focus()` inside an already-open popup,
  // never by a real Tab keypress — WebKit does not extend :focus-visible's
  // keyboard-modality carry-over to a *different* element than the one Tab
  // actually reached (unlike Blink), so the shared expectForcedColorsFocusRing
  // trick only holds for a naturally-first-tabbable target (e.g. Picker's own
  // trigger button, which IS cross-engine tagged).
  test("forced-colors: a menu item keeps a visible focus ring (WCAG 2.4.7)", async ({ page }) => {
    await page.goto(STORY)
    await page.getByRole("button", { name: "Actions", exact: true }).first().click()
    const row = page.getByRole("menuitem", { name: "Copy" }).first()
    await expect(row).toBeVisible()
    await expectForcedColorsFocusRing(page, row, undefined, "ArrowDown")
  })

  // The five locked StorySections (spec.md ## Anatomy) must exist by exact
  // name — a spec/story drift (a section renamed or dropped in one file but
  // not the other) fails here first.
  test("all five locked StorySections are present", { tag: "@browser-matrix" }, async ({ page }) => {
    await page.goto(STORY)
    for (const section of ["Styles", "Roles", "Content", "Sizes", "States & Content"]) {
      await expect(page.getByText(section, { exact: true })).toBeVisible()
    }
  })

  for (const vp of VIEWPORTS) {
    test(`screenshot baseline (${vp.name})`, { tag: "@visual" }, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" })
      await page.setViewportSize({ width: vp.width, height: vp.height })
      await page.goto(STORY)
      await page.getByRole("button", { name: "Actions", exact: true }).first().click()
      await expect(page.getByRole("menu").first()).toBeVisible()
      await expect(page).toHaveScreenshot(`menu-default-${vp.name}.png`, {
        maxDiffPixelRatio: 0.005,
        maxDiffPixels: 100,
      })
    })
  }

  // Per-state baselines (spec.md acceptance 3 / state_baselines.py): the
  // button-style trigger, a destructive item, and a nested submenu.
  test("screenshot baseline (button style)", { tag: "@visual" }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.setViewportSize({ width: 768, height: 600 })
    await page.goto(STORY)
    await page.getByRole("button", { name: "Actions", exact: true }).nth(1).click()
    await expect(page.getByRole("menu").first()).toBeVisible()
    await expect(page).toHaveScreenshot("menu-button-style-md.png", { maxDiffPixelRatio: 0.005, maxDiffPixels: 100 })
  })

  test("screenshot baseline (destructive)", { tag: "@visual" }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.setViewportSize({ width: 768, height: 600 })
    await page.goto(STORY)
    await page.getByRole("button", { name: "Actions", exact: true }).first().click()
    await expect(page.getByRole("menuitem", { name: "Delete" }).first()).toBeVisible()
    await expect(page).toHaveScreenshot("menu-destructive-md.png", { maxDiffPixelRatio: 0.005, maxDiffPixels: 100 })
  })

  test("screenshot baseline (nested submenu)", { tag: "@visual" }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.setViewportSize({ width: 768, height: 600 })
    await page.goto(STORY)
    // The Content StoryBlock's trigger — the fourth "Actions" trigger on the
    // page (Styles renders two, Roles one, then this one).
    await page.getByRole("button", { name: "Actions", exact: true }).nth(3).click()
    await page.getByRole("menuitem", { name: "Open Recent" }).first().click()
    await expect(page.getByRole("menuitem", { name: "Document 1" }).first()).toBeVisible()
    await expect(page).toHaveScreenshot("menu-nested-submenu-md.png", { maxDiffPixelRatio: 0.005, maxDiffPixels: 100 })
  })

  // Universal per-state baselines (state_baselines.py): a keyboard-focused
  // menuitem and the whole-control disabled trigger.
  test("screenshot baseline (focused)", { tag: "@visual" }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.setViewportSize({ width: 768, height: 600 })
    await page.goto(STORY)
    await page.getByRole("button", { name: "Actions", exact: true }).first().click()
    await page.keyboard.press("ArrowDown")
    await expect(page).toHaveScreenshot("menu-focused-md.png", { maxDiffPixelRatio: 0.005, maxDiffPixels: 100 })
  })

  test("screenshot baseline (disabled)", { tag: "@visual" }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.setViewportSize({ width: 768, height: 600 })
    await page.goto(STORY)
    await expect(page.getByRole("button", { name: "Actions disabled", exact: true })).toBeVisible()
    await expect(page).toHaveScreenshot("menu-disabled-md.png", { maxDiffPixelRatio: 0.005, maxDiffPixels: 100 })
  })

  // Cross-browser matrix (audit §6.9/§9): one representative visual state
  // captured on WebKit and Firefox in addition to Chromium.
  test("browser-matrix: item press dismisses the menu (per-engine visual) @visual", {
    tag: ["@safari", "@firefox"],
  }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.setViewportSize({ width: 768, height: 600 })
    await page.goto(STORY)
    await page.getByRole("button", { name: "Actions", exact: true }).first().click()
    await expect(page.getByRole("menu").first()).toBeVisible()
    await expect(page).toHaveScreenshot("menu-browser-matrix-open.png", {
      maxDiffPixelRatio: 0.01,
      maxDiffPixels: 150,
    })
  })
})

test.describe("Menu recursive drill-in", () => {
  const recursiveStory = "/iframe.html?id=controls-menu--recursive&viewMode=story"
  const openDeepest = async (page: import("@playwright/test").Page): Promise<void> => {
    await page.goto(recursiveStory)
    await page.getByRole("button", { name: "Recursive commands", exact: true }).click()
    await page.getByRole("menuitem", { name: "More", exact: true }).press("Enter")
    await expect(page.getByRole("menuitem", { name: "Deeper", exact: true })).toBeFocused()
    await page.keyboard.press("Space")
    await expect(page.getByRole("menuitem", { name: "Deepest", exact: true })).toBeFocused()
    await page.keyboard.press("ArrowRight")
    await expect(page.getByRole("menuitem", { name: "First", exact: true })).toBeFocused()
  }

  test("recursive sections/submenus preserve boundaries, parent focus and one command activation", {
    tag: "@browser-matrix",
  }, async ({ page }) => {
    await openDeepest(page)
    await page.keyboard.press("End")
    await expect(page.getByRole("menuitem", { name: "Last", exact: true })).toBeFocused()
    await page.keyboard.press("Home")
    await expect(page.getByRole("menuitem", { name: "First", exact: true })).toBeFocused()
    await page.keyboard.press("ArrowLeft")
    await expect(page.getByRole("menuitem", { name: "Deepest", exact: true })).toBeFocused()
    await page.keyboard.press("ArrowLeft")
    await expect(page.getByRole("menuitem", { name: "Deeper", exact: true })).toBeFocused()
    await page.keyboard.press("ArrowLeft")
    await expect(page.getByRole("menuitem", { name: "More", exact: true })).toBeFocused()
    await page.keyboard.press("ArrowRight")
    await page.keyboard.press("ArrowRight")
    await page.keyboard.press("ArrowRight")
    await expect(page.getByRole("menuitem", { name: "First", exact: true })).toBeFocused()
    await page.keyboard.press("Enter")
    await expect(page.getByRole("menu")).toHaveCount(0)
    await expect(page.getByText("Selections: 1", { exact: true })).toBeVisible()
    await expect(page.getByRole("button", { name: "Recursive commands", exact: true })).toHaveAttribute(
      "aria-expanded",
      "false",
    )
  })

  test("live nested collection removal restores a valid row and nearest surviving parent", {
    tag: "@browser-matrix",
  }, async ({ page }) => {
    await openDeepest(page)
    // Model an external collection update without moving focus to the controls.
    await page
      .getByRole("button", { name: "Remove first child", exact: true })
      .evaluate((button) => (button as HTMLButtonElement).click())
    await expect(page.getByRole("menuitem", { name: "Last", exact: true })).toBeFocused()
    await page
      .getByRole("button", { name: "Remove deepest submenu", exact: true })
      .evaluate((button) => (button as HTMLButtonElement).click())
    await expect(page.getByRole("menuitem", { name: "Fallback", exact: true })).toBeFocused()
    await page.keyboard.press("ArrowLeft")
    await expect(page.getByRole("menuitem", { name: "Deeper", exact: true })).toBeFocused()
  })
})
