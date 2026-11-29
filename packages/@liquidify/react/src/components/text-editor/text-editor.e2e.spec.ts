/**
 * TextEditor e2e + a11y + screenshot matrix — LQ-736.
 *
 * Drives the rendered Storybook surface (chrome-free /iframe.html) in real
 * Chromium: focus / typing, an axe accessibility scan with the HIG-warn policy
 * (ADR-0005 downgrades color-contrast to a warning), and screenshot baselines
 * across the platform × viewport matrix declared in spec.md ## Platforms.
 * Baselines land under tests/__screenshots__/ (playwright.config
 * snapshotPathTemplate).
 *
 * The default height check covers uncapped relative sizing from the native
 * textarea height.
 *
 * Browser matrix (audit §6.9/§9): the focus/input/type/axe/forced-colors
 * behavior tests below are tagged `@browser-matrix` (playwright.config wires
 * that tag into the `visual-webkit` and `visual-firefox` projects too, in
 * addition to the default `visual`/Chromium project) so the behavioral
 * contract is proven on all three engines. The screenshot baselines stay
 * `@visual`-only (Chromium) per the existing gate; one representative
 * per-engine visual state is added separately, tagged `@safari`/`@firefox`,
 * with its own engine-specific baseline.
 */
import { expect, test } from "@playwright/test"
import { runAxeWithHigPolicy } from "../../test-utils/axe"
import { expectForcedColorsFocusRing } from "../../test-utils/forced-colors"

const STORY = "/iframe.html?id=controls-texteditor--default&viewMode=story"

const VIEWPORTS = [
  { name: "sm", width: 640, height: 480 },
  { name: "md", width: 768, height: 600 },
  { name: "lg", width: 1024, height: 700 },
  { name: "xl", width: 1280, height: 800 },
  { name: "2xl", width: 1536, height: 900 },
] as const

test.describe("TextEditor", () => {
  test("the editor is focusable and accepts keyboard input", { tag: "@browser-matrix" }, async ({ page }) => {
    await page.goto(STORY)
    const editor = page.getByRole("textbox", { name: "Editable", exact: true })
    await editor.click()
    await editor.evaluate((element: HTMLTextAreaElement) =>
      element.setSelectionRange(element.value.length, element.value.length),
    )
    await editor.type(" More.")
    await expect(editor).toHaveValue(/More\.$/)
  })

  test("the disabled editor cannot receive focus or input", { tag: "@browser-matrix" }, async ({ page }) => {
    await page.goto(STORY)
    const editor = page.getByRole("textbox", { name: "Disabled" })
    await expect(editor).toBeDisabled()
  })

  test("the editor always renders as a textarea", { tag: "@browser-matrix" }, async ({ page }) => {
    await page.goto(STORY)
    const editor = page.getByRole("textbox", { name: "Editable", exact: true })
    await expect(editor).toHaveJSProperty("tagName", "TEXTAREA")
  })

  test("Enter inserts a newline rather than submitting", { tag: "@browser-matrix" }, async ({ page }) => {
    await page.goto(STORY)
    const editor = page.getByRole("textbox", { name: "Editable", exact: true })
    await editor.click()
    await editor.evaluate((element: HTMLTextAreaElement) =>
      element.setSelectionRange(element.value.length, element.value.length),
    )
    await editor.press("Enter")
    await editor.type("next line")
    await expect(editor).toHaveValue(/next line$/)
  })

  test("the default editor has uncapped relative sizing", { tag: "@browser-matrix" }, async ({ page }) => {
    await page.goto(STORY)
    const editor = page.getByRole("textbox", { name: "Editable", exact: true })
    await expect(editor).not.toHaveAttribute("rows")
    const root = page.locator(".lq-text-editor").first()
    await expect(root).toHaveAttribute("data-sizing", "relative")
    await expect(editor).toHaveCSS("max-height", "none")
  })

  test("sizing='content' grows the region where field-sizing ships, scrolls where it does not", {
    tag: "@browser-matrix",
  }, async ({ page }) => {
    await page.goto(STORY)
    const editor = page.getByRole("textbox", { name: "Content", exact: true })
    const before = await editor.evaluate((el) => el.getBoundingClientRect().height)
    await editor.click()
    await editor.evaluate((element: HTMLTextAreaElement) =>
      element.setSelectionRange(element.value.length, element.value.length),
    )
    for (let i = 0; i < 4; i += 1) {
      await editor.press("Enter")
      await editor.type(`grown line ${i}`)
    }
    const after = await editor.evaluate((el) => el.getBoundingClientRect().height)

    // Growth is `field-sizing: content` behind an @supports guard (spec.md
    // ## Interaction, A4 browser floor). Chromium 123+ / Safari 18.4+ grow;
    // engines without it — Firefox today — must fall back to a scrolling
    // region, never a clipped one. Both halves are the shipped contract, so
    // the test asserts whichever one this engine is actually bound by.
    const supportsFieldSizing = await page.evaluate(() => CSS.supports("field-sizing", "content"))
    if (supportsFieldSizing) {
      expect(after).toBeGreaterThan(before)
    } else {
      expect(after).toBeCloseTo(before, 0)
      expect(await editor.evaluate((el) => el.scrollHeight > el.clientHeight)).toBe(true)
    }
  })

  test("sizing='fixed' pins the region and scrolls instead of growing", { tag: "@browser-matrix" }, async ({
    page,
  }) => {
    await page.goto(STORY)
    const editor = page.getByRole("textbox", { name: "Fixed", exact: true })
    const before = await editor.evaluate((el) => el.getBoundingClientRect().height)
    await editor.click()
    await editor.evaluate((element: HTMLTextAreaElement) =>
      element.setSelectionRange(element.value.length, element.value.length),
    )
    for (let i = 0; i < 4; i += 1) {
      await editor.press("Enter")
      await editor.type(`grown line ${i}`)
    }
    const after = await editor.evaluate((el) => el.getBoundingClientRect().height)
    expect(after).toBeCloseTo(before, 0)
    // The overflow is reachable rather than clipped.
    expect(await editor.evaluate((el) => el.scrollHeight > el.clientHeight)).toBe(true)
  })

  test("resizable exposes the native handle only where opted in", { tag: "@browser-matrix" }, async ({ page }) => {
    await page.goto(STORY)
    const resize = (name: string) =>
      page.getByRole("textbox", { name, exact: true }).evaluate((el) => getComputedStyle(el).resize)
    expect(await resize("Resizable")).toBe("vertical")
    expect(await resize("Fixed")).toBe("none")
  })

  test("axe: no blocking accessibility violations (HIG-warn policy)", { tag: "@browser-matrix" }, async ({ page }) => {
    await page.goto(STORY)
    const blocking = await runAxeWithHigPolicy(page, ".lq-text-editor")
    expect(blocking).toEqual([])
  })

  test("forced-colors: focus ring survives as a system outline (WCAG 2.4.7)", { tag: "@browser-matrix" }, async ({
    page,
  }) => {
    await page.goto(STORY)
    await expectForcedColorsFocusRing(
      page,
      page.getByRole("textbox", { name: "Editable", exact: true }),
      ".lq-text-editor-shell",
    )
  })

  for (const vp of VIEWPORTS) {
    test(`screenshot baseline (${vp.name})`, { tag: "@visual" }, async ({ page }) => {
      // Full-viewport capture (not the element box) is the only way the matrix
      // produces 5 visually distinct baselines. Reduced motion removes animation
      // timing as a snapshot variable.
      await page.emulateMedia({ reducedMotion: "reduce" })
      await page.setViewportSize({ width: vp.width, height: vp.height })
      await page.goto(STORY)
      // Gate on the page having rendered before the full-viewport capture.
      await page.getByRole("textbox", { name: "Editable", exact: true }).waitFor()
      // 15s: the xl/2xl fullPage captures are the largest screenshots in the
      // suite and exceed the 5s expect default only under full-gate load.
      await expect(page).toHaveScreenshot(`text-editor-default-${vp.name}.png`, {
        maxDiffPixelRatio: 0.005,
        maxDiffPixels: 100,
        fullPage: true,
        timeout: 15_000,
      })
    })
  }

  test("screenshot baseline (focused)", { tag: "@visual" }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.setViewportSize({ width: 768, height: 600 })
    await page.goto(STORY)
    await page.getByRole("textbox", { name: "Editable", exact: true }).click()
    await expect(page).toHaveScreenshot("text-editor-focused-md.png", { maxDiffPixelRatio: 0.005, maxDiffPixels: 100 })
  })

  test("screenshot baseline (disabled)", { tag: "@visual" }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.setViewportSize({ width: 768, height: 600 })
    await page.goto(STORY)
    await expect(page.getByRole("textbox", { name: "Disabled" })).toBeVisible()
    await expect(page).toHaveScreenshot("text-editor-disabled-md.png", { maxDiffPixelRatio: 0.005, maxDiffPixels: 100 })
  })

  // Browser matrix (audit §6.9/§9): one representative visual state captured
  // on WebKit and Firefox in addition to Chromium — an engine-specific
  // baseline alongside the Chromium `@visual` matrix above (own filename, own
  // `{projectName}` snapshot folder), paired with the same functional
  // assertion the Chromium "focusable and accepts keyboard input" test
  // carries.
  test("browser-matrix: editable editor renders and accepts input (per-engine visual) @visual", {
    tag: ["@safari", "@firefox"],
  }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.setViewportSize({ width: 768, height: 600 })
    await page.goto(STORY)
    const editor = page.getByRole("textbox", { name: "Editable", exact: true })
    await editor.click()
    await editor.evaluate((element: HTMLTextAreaElement) =>
      element.setSelectionRange(element.value.length, element.value.length),
    )
    await editor.type(" More.")
    await expect(editor).toHaveValue(/More\.$/)
    await expect(editor).toHaveScreenshot("text-editor-browser-matrix-editable.png", {
      maxDiffPixelRatio: 0.01,
      maxDiffPixels: 150,
    })
  })
})
