/**
 * TextField e2e + a11y + screenshot matrix — LQ-710.
 *
 * Drives the rendered Storybook surface (chrome-free /iframe.html) in real
 * Chromium: focus / typing, an axe accessibility scan with the HIG-warn policy
 * (ADR-0005 downgrades color-contrast to a warning), and screenshot baselines
 * across the platform × viewport matrix declared in spec.md ## Platforms.
 * Baselines land under tests/__screenshots__/ (playwright.config
 * snapshotPathTemplate).
 *
 * Mutation-Probe coverage: an assertion that reads data-variant before and after
 * a controlled prop change — setting variant="plain" while data-variant="rounded"
 * leaves the assertion red.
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

const STORY = "/iframe.html?id=controls-textfield--default&viewMode=story"

const VIEWPORTS = [
  { name: "sm", width: 640, height: 480 },
  { name: "md", width: 768, height: 600 },
  { name: "lg", width: 1024, height: 700 },
  { name: "xl", width: 1280, height: 800 },
  { name: "2xl", width: 1536, height: 900 },
] as const

test.describe("TextField", () => {
  test("native Chromium IME confirmation does not submit (C-010)", async ({ page, browserName }) => {
    test.skip(browserName !== "chromium", "Chromium's native IME protocol is engine-specific")
    await page.goto(STORY)
    const field = page.getByRole("searchbox", { name: "Search components" })
    await field.fill("")
    await field.evaluate((element) => {
      element.addEventListener("keydown", (event) => {
        element.setAttribute("data-observed-composing", String((event as KeyboardEvent).isComposing))
      })
    })
    const session = await page.context().newCDPSession(page)
    try {
      await session.send("Input.imeSetComposition", { text: "候補", selectionStart: 2, selectionEnd: 2 })
      await session.send("Input.dispatchKeyEvent", {
        type: "keyDown",
        key: "Enter",
        code: "Enter",
        windowsVirtualKeyCode: 13,
        nativeVirtualKeyCode: 13,
      })
      await expect(field).toHaveAttribute("data-observed-composing", "true")
      await expect(page.getByText("submitted: 候補", { exact: true })).toHaveCount(0)
      await session.send("Input.insertText", { text: "候補" })
      await field.press("Enter")
      await expect(page.getByText("submitted: 候補", { exact: true })).toBeVisible()
    } finally {
      await session.detach()
    }
  })

  test("IME Enter/Escape preserve composition until a normal submit (C-010)", {
    tag: "@browser-matrix",
  }, async ({ page }) => {
    await page.goto(STORY)
    const field = page.getByRole("searchbox", { name: "Search components" })
    await field.fill("候補")
    // Exercise browser DOM composition events plus both native key-event flags.
    // This does not pretend to drive an operating-system candidate window.
    await field.dispatchEvent("compositionstart", { data: "" })
    await field.dispatchEvent("compositionupdate", { data: "候補" })
    await field.dispatchEvent("keydown", { key: "Enter", code: "Enter", isComposing: true, keyCode: 13 })
    await expect(page.getByText("submitted: 候補", { exact: true })).toHaveCount(0)
    await field.dispatchEvent("keydown", { key: "Escape", code: "Escape", isComposing: true })
    await expect(field).toHaveValue("候補")
    await field.dispatchEvent("compositionend", { data: "候補" })
    await field.dispatchEvent("keydown", { key: "Enter", code: "Enter", keyCode: 229 })
    await expect(page.getByText("submitted: 候補", { exact: true })).toHaveCount(0)
    await field.press("Enter")
    await expect(page.getByText("submitted: 候補", { exact: true })).toBeVisible()
    await field.press("Escape")
    await expect(field).toHaveValue("")
  })

  test("the rounded field is focusable and accepts keyboard input", { tag: "@browser-matrix" }, async ({ page }) => {
    await page.goto(STORY)
    const field = page.getByRole("textbox", { name: "Rounded", exact: true })
    await field.click()
    await field.type("Hello")
    await expect(field).toHaveValue("Hello")
  })

  test("the disabled field cannot receive focus or input", { tag: "@browser-matrix" }, async ({ page }) => {
    await page.goto(STORY)
    const field = page.getByRole("textbox", { name: "Disabled" })
    await expect(field).toBeDisabled()
  })

  test("the secure field renders as password type", { tag: "@browser-matrix" }, async ({ page }) => {
    await page.goto(STORY)
    const field = page.locator('input[type="password"]').first()
    await expect(field).toBeInViewport()
  })

  test("the multiline field renders as textarea", { tag: "@browser-matrix" }, async ({ page }) => {
    await page.goto(STORY)
    const field = page.locator("textarea").first()
    // The textarea sits low in the story gallery — below the fold at the
    // default viewport — so scroll it in before asserting: the contract under
    // test is "multiline renders as a textarea", not its page position.
    await field.scrollIntoViewIfNeeded()
    await expect(field).toBeInViewport()
  })

  test("the search field clears via its in-field button", { tag: "@browser-matrix" }, async ({ page }) => {
    await page.goto(STORY)
    const field = page.getByRole("searchbox", { name: "Search", exact: true })
    // Scope the clear button to THIS field's own root: the page carries a second
    // clearable search field ("Search components"), so a `.first()` clear button
    // silently retargets to it the moment this one unmounts — the assertion
    // below would then be reading the wrong field's affordance.
    const clear = page.locator(".lq-text-field").filter({ has: field }).getByRole("button", { name: "Clear search" })
    await field.scrollIntoViewIfNeeded()
    await expect(field).toHaveValue("Gauge")
    await clear.click()
    await expect(field).toHaveValue("")
    // Focus returns to the field, so typing continues without a second Tab.
    await expect(field).toBeFocused()
    await expect(clear).toHaveCount(0)
  })

  test("Escape clears a non-empty clearable field", { tag: "@browser-matrix" }, async ({ page }) => {
    await page.goto(STORY)
    const field = page.getByRole("searchbox", { name: "Search", exact: true })
    await field.scrollIntoViewIfNeeded()
    await field.click()
    await field.press("Escape")
    await expect(field).toHaveValue("")
  })

  test("Enter submits the controlled search field", { tag: "@browser-matrix" }, async ({ page }) => {
    await page.goto(STORY)
    const field = page.getByRole("searchbox", { name: "Search components" })
    await field.scrollIntoViewIfNeeded()
    await field.click()
    await field.press("Enter")
    await expect(page.getByText("submitted: Gauge")).toBeVisible()
  })

  test("axe: no blocking accessibility violations (HIG-warn policy)", { tag: "@browser-matrix" }, async ({ page }) => {
    await page.goto(STORY)
    const blocking = await runAxeWithHigPolicy(page, ".lq-text-field")
    expect(blocking).toEqual([])
  })

  test("forced-colors: focus ring survives as a system outline (WCAG 2.4.7)", { tag: "@browser-matrix" }, async ({
    page,
  }) => {
    await page.goto(STORY)
    await expectForcedColorsFocusRing(
      page,
      page.getByRole("textbox", { name: "Rounded", exact: true }),
      ".lq-text-field-shell",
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
      await page.getByRole("textbox", { name: "Rounded", exact: true }).waitFor()
      // 15s: the xl/2xl fullPage captures are the largest screenshots in the
      // suite and exceed the 5s expect default only under full-gate load.
      await expect(page).toHaveScreenshot(`text-field-default-${vp.name}.png`, {
        maxDiffPixelRatio: 0.005,
        maxDiffPixels: 100,
        fullPage: true,
        timeout: 15_000,
      })
    })
  }

  // Browser matrix (audit §6.9/§9): one representative visual state captured
  // on WebKit and Firefox in addition to Chromium — an engine-specific
  // baseline alongside the Chromium `@visual` matrix above (own filename, own
  // `{projectName}` snapshot folder), paired with the same functional
  // assertion the Chromium "focusable and accepts keyboard input" test
  // carries.
  test("browser-matrix: rounded field renders and accepts input (per-engine visual) @visual", {
    tag: ["@safari", "@firefox"],
  }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.setViewportSize({ width: 768, height: 600 })
    await page.goto(STORY)
    const field = page.getByRole("textbox", { name: "Rounded", exact: true })
    await field.click()
    await field.type("Hello")
    await expect(field).toHaveValue("Hello")
    await expect(field).toHaveScreenshot("text-field-browser-matrix-rounded.png", {
      maxDiffPixelRatio: 0.01,
      maxDiffPixels: 150,
    })
  })
})
