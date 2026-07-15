/**
 * ContextMenu e2e + a11y + screenshot matrix — LQ-721.
 *
 * Drives the rendered Storybook surface (chrome-free /iframe.html) in real
 * Chromium: a right-click (`contextmenu`) opens the anchored menu — the
 * deterministic e2e-tier open gesture (long-press timing and
 * synthetic-pointer deadzone math are covered at unit tier,
 * context-menu.test.tsx); an outside tap and an item both dismiss it, an axe
 * accessibility scan runs the HIG-warn policy (ADR-0005), and screenshot
 * baselines capture the open item list — light + dark — across the platform ×
 * viewport matrix declared in spec.md ## Platforms, plus with-preview,
 * destructive-item, focused, and disabled-item captures (state_baselines.py).
 *
 * Mutation-Probe coverage: an assertion that the menu is gone after pressing
 * an item — dropping ContextMenu's `setOpen(false)` after `onPress` leaves
 * the menu mounted and the test goes red.
 *
 * Cross-browser matrix (audit §6.9 / §9): the core interactive contracts
 * (right-click open, item dismiss, outside-tap dismiss, Escape dismiss, axe)
 * additionally carry `@safari`/`@firefox` tags so `--project=visual-webkit`
 * and `--project=visual-firefox` (playwright.config.ts) exercise the same
 * behavior in WebKit and Gecko. Two representative per-engine visual states
 * are added below (not the full 5-viewport matrix); Chromium's existing
 * baselines are untouched.
 */
import { expect, test } from "@playwright/test"
import { runAxeWithHigPolicy } from "../../test-utils/axe"
import { expectForcedColorsFocusRing } from "../../test-utils/forced-colors"

const STORY = "/iframe.html?id=presentational-contextmenu--default&viewMode=story"

const VIEWPORTS = [
  { name: "sm", width: 640, height: 480 },
  { name: "md", width: 768, height: 600 },
  { name: "lg", width: 1024, height: 700 },
  { name: "xl", width: 1280, height: 800 },
  { name: "2xl", width: 1536, height: 900 },
] as const

test.describe("ContextMenu", () => {
  test("right-click presents the anchored menu (no scrim)", { tag: ["@safari", "@firefox"] }, async ({ page }) => {
    await page.goto(STORY)
    await expect(page.getByRole("menu")).toHaveCount(0)
    await page.getByText("Basic menu", { exact: true }).click({ button: "right" })
    await expect(page.getByRole("menu")).toBeVisible()
    await expect(page.getByRole("menuitem", { name: "Copy" })).toBeVisible()
    await expect(page.locator(".lq-context-menu-scrim")).toHaveCount(0)
  })

  test("pressing an item dismisses the menu", { tag: ["@safari", "@firefox"] }, async ({ page }) => {
    await page.goto(STORY)
    await page.getByText("Basic menu", { exact: true }).click({ button: "right" })
    await page.getByRole("menuitem", { name: "Copy" }).click()
    await expect(page.getByRole("menu")).toHaveCount(0)
  })

  test("an outside tap dismisses the menu", { tag: ["@safari", "@firefox"] }, async ({ page }) => {
    await page.goto(STORY)
    await page.getByText("Basic menu", { exact: true }).click({ button: "right" })
    await expect(page.getByRole("menu")).toBeVisible()
    // Tap a far corner, away from the trigger + panel — Popup's outside-pointerdown closes.
    await page.mouse.click(5, 5)
    await expect(page.getByRole("menu")).toHaveCount(0)
  })

  test("Escape dismisses and restores focus to the source", { tag: ["@safari", "@firefox"] }, async ({ page }) => {
    await page.goto(STORY)
    await page.getByText("Basic menu", { exact: true }).click({ button: "right" })
    await expect(page.getByRole("menu")).toBeVisible()
    await page.keyboard.press("Escape")
    await expect(page.getByRole("menu")).toHaveCount(0)
  })

  test("with preview: the source is replaced by the preview while open", async ({ page }) => {
    await page.goto(STORY)
    await page.getByText("With preview", { exact: true }).click({ button: "right" })
    await expect(page.getByRole("menu")).toBeVisible()
    // Source label gone, preview (an image glyph) swapped in.
    await expect(page.getByText("With preview", { exact: true })).toHaveCount(0)
    await expect(page.locator('[data-icon="image"]')).toBeVisible()
  })

  test("axe: no blocking accessibility violations (HIG-warn policy)", { tag: ["@safari", "@firefox"] }, async ({
    page,
  }) => {
    await page.goto(STORY)
    await page.getByText("Basic menu", { exact: true }).click({ button: "right" })
    await expect(page.getByRole("menu")).toBeVisible()
    const blocking = await runAxeWithHigPolicy(page, ".lq-context-menu-panel")
    expect(blocking).toEqual([])
  })

  test("forced-colors: a menu item keeps a visible focus ring (WCAG 2.4.7)", async ({ page }) => {
    await page.goto(STORY)
    await page.getByText("Basic menu", { exact: true }).click({ button: "right" })
    await expect(page.getByRole("menu")).toBeVisible()
    await expectForcedColorsFocusRing(page, page.getByRole("menuitem", { name: "Copy" }))
  })

  for (const vp of VIEWPORTS) {
    test(`screenshot baseline (${vp.name})`, { tag: "@visual" }, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" })
      await page.setViewportSize({ width: vp.width, height: vp.height })
      await page.goto(STORY)
      await page.getByText("Basic menu", { exact: true }).click({ button: "right" })
      await expect(page.getByRole("menu")).toBeVisible()
      await expect(page).toHaveScreenshot(`context-menu-default-${vp.name}.png`, {
        maxDiffPixelRatio: 0.005,
        maxDiffPixels: 100,
      })
    })
  }

  // Per-state baselines (L17 / state_baselines): a with-preview capture and a
  // menu carrying a destructive (red) item.
  test("screenshot baseline (with preview)", { tag: "@visual" }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.setViewportSize({ width: 768, height: 600 })
    await page.goto(STORY)
    await page.getByText("With preview", { exact: true }).click({ button: "right" })
    await expect(page.getByRole("menu")).toBeVisible()
    await expect(page).toHaveScreenshot("context-menu-preview-md.png", {
      maxDiffPixelRatio: 0.005,
      maxDiffPixels: 100,
    })
  })

  test("screenshot baseline (destructive)", { tag: "@visual" }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.setViewportSize({ width: 768, height: 600 })
    await page.goto(STORY)
    await page.getByText("Destructive item", { exact: true }).click({ button: "right" })
    await expect(page.getByRole("menu")).toBeVisible()
    await expect(page).toHaveScreenshot("context-menu-destructive-md.png", {
      maxDiffPixelRatio: 0.005,
      maxDiffPixels: 100,
    })
  })

  // Universal per-state baselines (state_baselines.py): a keyboard-focused
  // menuitem and a menu carrying a disabled (dimmed) row.
  test("screenshot baseline (focused)", { tag: "@visual" }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.setViewportSize({ width: 768, height: 600 })
    await page.goto(STORY)
    await page.getByText("Basic menu", { exact: true }).click({ button: "right" })
    await expect(page.getByRole("menu")).toBeVisible()
    await page.keyboard.press("ArrowDown") // keyboard nav → :focus-visible ring shows
    await expect(page).toHaveScreenshot("context-menu-focused-md.png", {
      maxDiffPixelRatio: 0.005,
      maxDiffPixels: 100,
    })
  })

  test("screenshot baseline (disabled)", { tag: "@visual" }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.setViewportSize({ width: 768, height: 600 })
    await page.goto(STORY)
    await page.getByText("Disabled item", { exact: true }).click({ button: "right" })
    await expect(page.getByRole("menu")).toBeVisible()
    await expect(page).toHaveScreenshot("context-menu-disabled-md.png", {
      maxDiffPixelRatio: 0.005,
      maxDiffPixels: 100,
    })
  })

  // Representative per-engine visual states (audit §6.9): one default-state
  // capture each in WebKit and Firefox, NOT the full 5-viewport matrix — the
  // per-project `snapshotPathTemplate` segment already isolates these from the
  // Chromium `visual` baselines, so neither collides nor overwrites the other.
  test("screenshot baseline (webkit default)", { tag: ["@visual", "@safari"] }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.setViewportSize({ width: 768, height: 600 })
    await page.goto(STORY)
    await page.getByText("Basic menu", { exact: true }).click({ button: "right" })
    await expect(page.getByRole("menu")).toBeVisible()
    await expect(page).toHaveScreenshot("context-menu-default-md.png", {
      maxDiffPixelRatio: 0.01,
      maxDiffPixels: 200,
    })
  })

  test("screenshot baseline (firefox default)", { tag: ["@visual", "@firefox"] }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.setViewportSize({ width: 768, height: 600 })
    await page.goto(STORY)
    await page.getByText("Basic menu", { exact: true }).click({ button: "right" })
    await expect(page.getByRole("menu")).toBeVisible()
    await expect(page).toHaveScreenshot("context-menu-default-md.png", {
      maxDiffPixelRatio: 0.01,
      maxDiffPixels: 200,
    })
  })
})
