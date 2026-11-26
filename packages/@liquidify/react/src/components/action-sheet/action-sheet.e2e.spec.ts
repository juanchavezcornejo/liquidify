/**
 * ActionSheet e2e + a11y + screenshot matrix — LQ-729.
 *
 * Drives the rendered Storybook surface (chrome-free /iframe.html) in real
 * Chromium: a trigger presents the anchored action menu, an outside tap and an
 * action dismiss it, an axe accessibility scan runs the HIG-warn policy
 * (ADR-0005), and screenshot baselines capture the open action list across the
 * platform × viewport matrix declared in spec.md ## Platforms.
 *
 * Mutation-Probe coverage: an assertion that the menu is gone after pressing an
 * action — dropping ActionSheet's `setOpen(false)` after `onClick` leaves the
 * menu mounted and the test goes red.
 *
 * Cross-browser matrix (audit §6.9 / §9): the core interactive contracts
 * (present, action-press dismiss, outside-tap dismiss, axe) additionally
 * carry `@safari`/`@firefox` tags so `--project=visual-webkit` and
 * `--project=visual-firefox` (playwright.config.ts) exercise the same
 * behavior in WebKit and Gecko. Two representative per-engine visual states
 * are added below (not the full 5-viewport matrix); Chromium's existing
 * baselines are untouched.
 */
import { expect, test } from "@playwright/test"
import { runAxeWithHigPolicy } from "../../test-utils/axe"

const STORY = "/iframe.html?id=presentational-actionsheet--default&viewMode=story"

const VIEWPORTS = [
  { name: "sm", width: 640, height: 480 },
  { name: "md", width: 768, height: 600 },
  { name: "lg", width: 1024, height: 700 },
  { name: "xl", width: 1280, height: 800 },
  { name: "2xl", width: 1536, height: 900 },
] as const

test.describe("ActionSheet", () => {
  test("a trigger presents the anchored menu", { tag: ["@safari", "@firefox"] }, async ({ page }) => {
    await page.goto(STORY)
    await expect(page.getByRole("menu")).toHaveCount(0)
    await page.getByRole("button", { name: "Show actions" }).click()
    await expect(page.getByRole("menu")).toBeVisible()
    await expect(page.getByRole("menuitem", { name: "Take Photo" })).toBeVisible()
  })

  test("action-press: activating an action runs onClick, then the menu closes (dismissed)", {
    tag: ["@safari", "@firefox"],
  }, async ({ page }) => {
    await page.goto(STORY)
    await page.getByRole("button", { name: "Show actions" }).click()
    await page.getByRole("menuitem", { name: "Take Photo" }).click()
    await expect(page.getByRole("menu")).toHaveCount(0)
  })

  test("dismissed: an outside tap dismisses the menu", { tag: ["@safari", "@firefox"] }, async ({ page }) => {
    await page.goto(STORY)
    await page.getByRole("button", { name: "Show actions" }).click()
    await expect(page.getByRole("menu")).toBeVisible()
    await page.mouse.click(5, 5)
    await expect(page.getByRole("menu")).toHaveCount(0)
  })

  test("dismissed: focus leaving the menu preserves its outside target", { tag: ["@browser-matrix"] }, async ({
    page,
  }) => {
    await page.goto(STORY)
    const showActions = page.getByRole("button", { name: "Show actions" })
    await showActions.click()
    await expect(page.getByRole("menu")).toBeVisible()
    // Focus enters the first menuitem on open; move focus out of the menu.
    await page.getByRole("menuitem", { name: "Take Photo" }).focus()
    await page.getByRole("button", { name: "With visible title & message" }).focus()
    await expect(page.getByRole("menu")).toHaveCount(0)
    await expect(page.getByRole("button", { name: "With visible title & message" })).toBeFocused()
    await page.waitForTimeout(50)
    await expect(page.getByRole("button", { name: "With visible title & message" })).toBeFocused()
  })

  test("axe: no blocking accessibility violations (HIG-warn policy)", { tag: ["@safari", "@firefox"] }, async ({
    page,
  }) => {
    await page.goto(STORY)
    await page.getByRole("button", { name: "Show actions" }).click()
    await expect(page.getByRole("menu")).toBeVisible()
    const blocking = await runAxeWithHigPolicy(page, ".lq-action-sheet")
    expect(blocking).toEqual([])
  })

  test("forced-colors: a menu item keeps a visible focus ring (WCAG 2.4.7)", async ({ page }) => {
    await page.goto(STORY)
    await page.getByRole("button", { name: "Show actions" }).click()
    await expect(page.getByRole("menu")).toBeVisible()
    await page.emulateMedia({ forcedColors: "active" })
    // Tab now correctly dismisses this menu; use a navigation key to establish
    // keyboard modality while retaining an operable focused menu item.
    await page.keyboard.press("ArrowDown")
    const item = page.getByRole("menuitem", { name: "Choose from Library" })
    await expect(item).toBeFocused()
    await expect(item).not.toHaveCSS("outline-style", "none")
    expect(await item.evaluate((element) => Number.parseFloat(getComputedStyle(element).outlineWidth))).toBeGreaterThan(
      0,
    )
  })

  for (const vp of VIEWPORTS) {
    test(`screenshot baseline (${vp.name})`, { tag: "@visual" }, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" })
      await page.setViewportSize({ width: vp.width, height: vp.height })
      await page.goto(STORY)
      await page.getByRole("button", { name: "Show actions" }).click()
      await expect(page.getByRole("menu")).toBeVisible()
      await expect(page).toHaveScreenshot(`action-sheet-default-${vp.name}.png`, {
        maxDiffPixelRatio: 0.005,
        maxDiffPixels: 100,
      })
    })
  }

  // Per-state baselines (L17 / state_baselines): a keyboard-focused menuitem and
  // a menu carrying a disabled (dimmed) row.
  test("screenshot baseline (focused)", { tag: "@visual" }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.setViewportSize({ width: 768, height: 600 })
    await page.goto(STORY)
    await page.getByRole("button", { name: "Show actions" }).click()
    await expect(page.getByRole("menu")).toBeVisible()
    await page.keyboard.press("ArrowDown") // keyboard nav → :focus-visible ring shows
    await expect(page).toHaveScreenshot("action-sheet-focused-md.png", { maxDiffPixelRatio: 0.005, maxDiffPixels: 100 })
  })

  test("screenshot baseline (action-disabled)", { tag: "@visual" }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.setViewportSize({ width: 768, height: 600 })
    await page.goto(STORY)
    await page.getByRole("button", { name: "Roles" }).click()
    await expect(page.getByRole("menu")).toBeVisible()
    await expect(page).toHaveScreenshot("action-sheet-disabled-md.png", {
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
    await page.getByRole("button", { name: "Show actions" }).click()
    await expect(page.getByRole("menu")).toBeVisible()
    await expect(page).toHaveScreenshot("action-sheet-default-md.png", {
      maxDiffPixelRatio: 0.01,
      maxDiffPixels: 200,
    })
  })

  test("screenshot baseline (firefox default)", { tag: ["@visual", "@firefox"] }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.setViewportSize({ width: 768, height: 600 })
    await page.goto(STORY)
    await page.getByRole("button", { name: "Show actions" }).click()
    await expect(page.getByRole("menu")).toBeVisible()
    await expect(page).toHaveScreenshot("action-sheet-default-md.png", {
      maxDiffPixelRatio: 0.01,
      maxDiffPixels: 200,
    })
  })
})

const INTERACTIONS = "/iframe.html?id=internal-actionsheet-regressions--interactions&viewMode=story"
const preferenceModes = ["normal", "os-increased", "app-increased", "forced-colors"] as const
for (const mode of preferenceModes)
  for (const theme of ["light", "dark"] as const) {
    test(
      `mixed input and native Tab departure: ${mode} / ${theme}`,
      { tag: mode === "normal" ? "@browser-matrix" : [] },
      async ({ page }, testInfo) => {
        await page.emulateMedia({
          colorScheme: theme,
          contrast: mode === "os-increased" ? "more" : "no-preference",
          forcedColors: mode === "forced-colors" ? "active" : "none",
          reducedMotion: "reduce",
        })
        await page.goto(
          `${INTERACTIONS}&globals=labTheme:${theme};labContrast:${mode === "app-increased" ? "on" : "auto"}`,
        )
        const trigger = page.getByRole("button", { name: "Open photo commands", exact: true })
        await trigger.click()
        const menu = page.getByRole("menu", { name: "Photo commands", exact: true })
        await expect(menu).toBeVisible()
        if (mode === "app-increased") await expect(menu).toHaveAttribute("data-glass-contrast", "on")
        const colors = await menu.locator("button").evaluateAll((rows) =>
          rows.map((row) => {
            const style = getComputedStyle(row)
            return {
              name: row.textContent,
              color: style.color,
              background: style.backgroundColor,
              border: style.borderColor,
              outline: style.outline,
              ancestors: Array.from(
                (function* (node: HTMLElement | null): Generator<HTMLElement> {
                  while (node) {
                    yield node
                    node = node.parentElement
                  }
                })(row.parentElement),
              ).map((node) => ({
                tag: node.tagName,
                background: getComputedStyle(node).backgroundColor,
                color: getComputedStyle(node).color,
              })),
            }
          }),
        )
        await testInfo.attach("preference-colors", {
          body: JSON.stringify({
            mode,
            theme,
            colors,
            media: await page.evaluate(() => ({
              dark: matchMedia("(prefers-color-scheme: dark)").matches,
              contrast: matchMedia("(prefers-contrast: more)").matches,
              forced: matchMedia("(forced-colors: active)").matches,
            })),
          }),
          contentType: "application/json",
        })
        await page.getByRole("menuitem", { name: "Delete", exact: true }).click()
        await page.keyboard.press("ArrowDown")
        await expect(page.getByRole("menuitem", { name: "Cancel", exact: true })).toBeFocused()
        await page.keyboard.press("ArrowUp")
        await expect(page.getByRole("menuitem", { name: "Delete", exact: true })).toBeFocused()
        await page.keyboard.press("ArrowUp")
        await expect(page.getByRole("menuitem", { name: "Copy", exact: true })).toBeFocused()
        await expect(page.getByTestId("action-events")).toHaveText('["open:true","delete"]')
        await page.keyboard.press("Tab")
        await expect(menu).toHaveCount(0)
        await expect(page.getByTestId("action-events")).toHaveText('["open:true","delete","open:false"]')
        await trigger.focus()
        await page.keyboard.press("Enter")
        await expect(menu).toBeVisible()
        await page.keyboard.press("Shift+Tab")
        await expect(menu).toHaveCount(0)
        await expect(page.getByTestId("action-events")).toHaveText(
          '["open:true","delete","open:false","open:true","open:false"]',
        )
      },
    )
  }

test("Popover keeps internal and canceled Tab, ignores incidental blur, and owns nested focus", {
  tag: "@browser-matrix",
}, async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto(INTERACTIONS)
  await page.getByRole("button", { name: "Open tab panel", exact: true }).click()
  const panel = page.getByRole("dialog", { name: "Tab panel", exact: true })
  await expect(page.getByRole("textbox", { name: "First field", exact: true })).toBeFocused()
  await page.keyboard.press("Tab")
  await expect(page.getByRole("textbox", { name: "Last field", exact: true })).toBeFocused()
  await expect(panel).toBeVisible()
  await page.keyboard.press("Shift+Tab")
  await expect(page.getByRole("textbox", { name: "First field", exact: true })).toBeFocused()
  await page.getByRole("textbox", { name: "First field", exact: true }).evaluate((element) => element.blur())
  await expect(panel).toBeVisible()
  await page.keyboard.press("Escape")
  await page.getByRole("checkbox", { name: "Cancel Tab", exact: true }).check()
  await page.getByRole("button", { name: "Open tab panel", exact: true }).click()
  await page.keyboard.press("Tab")
  await expect(page.getByRole("textbox", { name: "First field", exact: true })).toBeFocused()
  await expect(panel).toBeVisible()
  await page.keyboard.press("Escape")
  await page.getByRole("button", { name: "Open outer panel", exact: true }).click()
  const outer = page.getByRole("dialog", { name: "Outer panel", exact: true })
  await page.getByRole("button", { name: "Open nested commands", exact: true }).click()
  await expect(page.getByRole("menu", { name: "Nested commands", exact: true })).toBeVisible()
  await expect(outer).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(page.getByRole("menu", { name: "Nested commands", exact: true })).toHaveCount(0)
  await expect(page.getByRole("button", { name: "Open nested commands", exact: true })).toBeFocused()
  await expect(outer).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(outer).toHaveCount(0)
})

test("Tab emits one rejected close request and pending unmount cannot notify an obsolete owner", {
  tag: "@browser-matrix",
}, async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto(INTERACTIONS)
  await page.getByRole("checkbox", { name: "Reject close requests", exact: true }).check()
  await page.getByRole("button", { name: "Open photo commands", exact: true }).click()
  await page.keyboard.press("Tab")
  await expect(page.getByTestId("action-events")).toHaveText('["open:true","open:false"]')
  await expect(page.getByRole("menu", { name: "Photo commands", exact: true })).toBeVisible()
  await page.waitForTimeout(40)
  await expect(page.getByTestId("action-events")).toHaveText('["open:true","open:false"]')
  await page.goto(INTERACTIONS)
  await page.getByRole("button", { name: "Open photo commands", exact: true }).click()
  await page.getByRole("menuitem", { name: "Save", exact: true }).evaluate((element) => {
    element.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab", bubbles: true, cancelable: true }))
    Array.from(document.querySelectorAll("button"))
      .find((button) => button.textContent === "Unmount target")
      ?.click()
  })
  await expect(page.getByRole("menu")).toHaveCount(0)
  await expect(page.getByTestId("action-events")).toHaveText('["open:true"]')
})
