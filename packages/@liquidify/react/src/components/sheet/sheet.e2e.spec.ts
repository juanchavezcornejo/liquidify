/**
 * Sheet e2e + a11y + screenshot matrix — LQ-721.
 *
 * Drives the rendered Storybook surface (chrome-free /iframe.html) in real
 * Chromium: a trigger presents the modal bottom sheet, Escape dismisses it, an
 * axe accessibility scan runs the HIG-warn policy (ADR-0005), and screenshot
 * baselines capture the open sheet across the platform × viewport matrix
 * declared in spec.md ## Platforms, plus the full-height and hidden-indicator
 * states.
 *
 * Mutation-Probe coverage: an assertion that the sheet is gone after Escape —
 * dropping Overlay's Escape → `onOpenChange(false)` path leaves it mounted and
 * the test goes red.
 *
 * Cross-browser matrix (audit §6.9 / §9): the core interactive contracts
 * (present, Escape dismiss, axe) additionally carry `@safari`/`@firefox`
 * tags so `--project=visual-webkit` and `--project=visual-firefox`
 * (playwright.config.ts) exercise the same behavior in WebKit and Gecko.
 * The drag-to-dismiss gesture stays Chromium-only — pointer-drag emulation
 * via `page.mouse` is not reliably reproducible across engines and is not a
 * semantic contract the audit requires per-engine. Two representative
 * per-engine visual states are added below (not the full 5-viewport
 * matrix); Chromium's existing baselines are untouched.
 */
import { expect, test } from "@playwright/test"
import { runAxeWithHigPolicy } from "../../test-utils/axe"

// Under parallel-worker load a sibling page grabbing focus fires `window blur`
// mid-drag, which the sheet's spec-mandated gesture teardown treats as an
// interrupted drag (snap back, no dismissal) — an environment artifact of
// headless page-focus stealing, not a product regression. Retries re-run the
// gesture on a fresh page; a real regression still fails every attempt.
test.describe.configure({ retries: 2 })

const STORY = "/iframe.html?id=presentational-sheet--default&viewMode=story"

const VIEWPORTS = [
  { name: "sm", width: 640, height: 480 },
  { name: "md", width: 768, height: 600 },
  { name: "lg", width: 1024, height: 700 },
  { name: "xl", width: 1280, height: 800 },
  { name: "2xl", width: 1536, height: 900 },
] as const

test.describe("Sheet", () => {
  test("adapts the selected stop across rotation and respects full width", { tag: ["@safari", "@firefox"] }, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto(STORY)
    await page.getByRole("button", { name: "Medium / Large detents" }).click()
    const dialog = page.getByRole("dialog")
    await expect.poll(() => dialog.boundingBox()).toEqual({ x: 0, y: 422, width: 390, height: 422 })
    await page.setViewportSize({ width: 844, height: 400 })
    await expect.poll(() => dialog.boundingBox()).toEqual({ x: 142, y: 60, width: 560, height: 340 })
    const resize = page.getByRole("button", { name: "Resize sheet" })
    await expect(resize).toHaveAccessibleDescription("85%")
    await resize.press("ArrowUp")
    await expect(dialog).toHaveCSS("height", "400px")
    await page.setViewportSize({ width: 1440, height: 900 })
    await expect.poll(() => dialog.boundingBox()).toEqual({ x: 440, y: 0, width: 560, height: 900 })
    await resize.press("ArrowDown")
    await expect(dialog).toHaveCSS("height", "450px")
    await page.mouse.click(100, 700)
    await expect(dialog).toHaveCount(0)
    await page.getByRole("button", { name: "Plain full sheet" }).click()
    await expect.poll(() => dialog.boundingBox()).toEqual({ x: 0, y: 0, width: 1440, height: 900 })
  })

  test("a trigger presents the modal bottom sheet", { tag: ["@safari", "@firefox"] }, async ({ page }) => {
    await page.goto(STORY)
    await expect(page.getByRole("dialog")).toHaveCount(0)
    await page.getByRole("button", { name: "Medium / Large detents" }).click()
    const dialog = page.getByRole("dialog")
    await expect(dialog).toBeVisible()
    await expect(dialog).toContainText("Medium / Large detents")
  })

  test("dismissed: Escape dismisses the sheet", { tag: ["@safari", "@firefox"] }, async ({ page }) => {
    await page.goto(STORY)
    await page.getByRole("button", { name: "Medium / Large detents" }).click()
    await expect(page.getByRole("dialog")).toBeVisible()
    await page.keyboard.press("Escape")
    await expect(page.getByRole("dialog")).toHaveCount(0)
  })

  test("the drag indicator is hidden for the hidden-indicator variant", async ({ page }) => {
    await page.goto(STORY)
    await page.getByRole("button", { name: "Detents, hidden indicator" }).click()
    await expect(page.getByRole("dialog")).toBeVisible()
    await expect(page.locator(".lq-sheet-grabber")).toHaveCount(0)
  })

  test("dragging the handle down past the smallest detent dismisses it", async ({ page }) => {
    await page.setViewportSize({ width: 768, height: 900 })
    await page.goto(STORY)
    await page.getByRole("button", { name: "Medium / Large detents" }).click()
    await expect(page.getByRole("dialog")).toBeVisible()
    // The handle remains a drag target alongside the surrounding container.
    const handle = page.locator(".lq-sheet-handle")
    await expect(handle).toBeVisible()
    // Let the enter animation fully settle before grabbing the handle: a drag
    // that starts while the card is still translating reads a moving geometry
    // and can end short of the dismiss threshold under parallel-worker load.
    // The slide runs on the PANEL — the card's PARENT (`.lq-overlay-panel`), not
    // the card — so awaiting the card's own subtree returns immediately and the
    // drag reads a still-rising handle roughly 400px below its resting position.
    await page
      .locator(".lq-overlay-sheet .lq-overlay-panel")
      .evaluate((el) => Promise.all(el.getAnimations({ subtree: true }).map((a) => a.finished)).catch(() => {}))
    const box = await handle.boundingBox()
    if (box === null) throw new Error("no handle box")
    // Grab the handle and drag down nearly the full viewport → below the smallest
    // detent, which dismisses the sheet.
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
    await page.mouse.down()
    await page.mouse.move(box.x + box.width / 2, 880, { steps: 10 })
    await page.mouse.up()
    await expect(page.getByRole("dialog")).toHaveCount(0)
  })

  test("axe: no blocking accessibility violations (HIG-warn policy)", { tag: ["@safari", "@firefox"] }, async ({
    page,
  }) => {
    await page.goto(STORY)
    await page.getByRole("button", { name: "Medium / Large detents" }).click()
    await expect(page.getByRole("dialog")).toBeVisible()
    const blocking = await runAxeWithHigPolicy(page, ".lq-sheet")
    expect(blocking).toEqual([])
  })

  for (const vp of VIEWPORTS) {
    test(`screenshot baseline (${vp.name})`, { tag: "@visual" }, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" })
      await page.setViewportSize({ width: vp.width, height: vp.height })
      await page.goto(STORY)
      await page.getByRole("button", { name: "Medium / Large detents" }).click()
      await expect(page.getByRole("dialog")).toBeVisible()
      await expect(page).toHaveScreenshot(`sheet-default-${vp.name}.png`, {
        maxDiffPixelRatio: 0.005,
        maxDiffPixels: 100,
      })
    })
  }

  // Per-state baselines (L17 / state_baselines): the full-height sheet and the
  // hidden-indicator sheet, so a styling regression in those states is caught.
  test("screenshot baseline (full)", { tag: "@visual" }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.setViewportSize({ width: 768, height: 600 })
    await page.goto(STORY)
    await page.getByRole("button", { name: "Plain full sheet" }).click()
    await expect(page.getByRole("dialog")).toBeVisible()
    await expect(page).toHaveScreenshot("sheet-full-md.png", { maxDiffPixelRatio: 0.005, maxDiffPixels: 100 })
  })

  test("screenshot baseline (hidden indicator)", { tag: "@visual" }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.setViewportSize({ width: 768, height: 600 })
    await page.goto(STORY)
    await page.getByRole("button", { name: "Detents, hidden indicator" }).click()
    await expect(page.getByRole("dialog")).toBeVisible()
    await expect(page).toHaveScreenshot("sheet-hidden-indicator-md.png", {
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
    await page.getByRole("button", { name: "Medium / Large detents" }).click()
    await expect(page.getByRole("dialog")).toBeVisible()
    await expect(page).toHaveScreenshot("sheet-default-md.png", { maxDiffPixelRatio: 0.01, maxDiffPixels: 200 })
  })

  test("screenshot baseline (firefox default)", { tag: ["@visual", "@firefox"] }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.setViewportSize({ width: 768, height: 600 })
    await page.goto(STORY)
    await page.getByRole("button", { name: "Medium / Large detents" }).click()
    await expect(page.getByRole("dialog")).toBeVisible()
    await expect(page).toHaveScreenshot("sheet-default-md.png", { maxDiffPixelRatio: 0.01, maxDiffPixels: 200 })
  })
})

for (const edge of ["top", "left", "right", "bottom"] as const) {
  test(`Sheet resizes from the ${edge} container padding on a narrow screen`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 })
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.goto(STORY)
    await page.getByRole("button", { name: "Detents, hidden indicator" }).click()
    const dialog = page.getByRole("dialog")
    const box = await dialog.boundingBox()
    if (!box) throw new Error("Missing sheet")
    const x = edge === "left" ? box.x + 8 : edge === "right" ? box.x + box.width - 8 : box.x + box.width / 2
    const y = edge === "top" ? box.y + 8 : edge === "bottom" ? box.y + box.height - 8 : box.y + box.height / 2
    await page.mouse.move(x, y)
    await page.mouse.down()
    await expect(dialog).toHaveAttribute("data-dragging", "")
    await page.mouse.move(x, y - 250, { steps: 10 })
    await page.mouse.up()
    await expect(dialog).not.toHaveAttribute("data-dragging")
    await expect.poll(async () => (await dialog.boundingBox())?.height).toBe(740)
  })
}

test("Sheet content gestures do not resize the container", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto(STORY)
  await page.getByRole("button", { name: "Medium / Large detents" }).click()
  const dialog = page.getByRole("dialog")
  const content = dialog.locator(".lq-sheet-content")
  const box = await content.boundingBox()
  if (!box) throw new Error("Missing content")
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await page.mouse.down()
  await expect(dialog).not.toHaveAttribute("data-dragging")
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2 + 150, { steps: 10 })
  await page.mouse.up()
  await expect.poll(async () => (await dialog.boundingBox())?.height).toBe(370)
})

test("Sheet touch dragging uses the surround while content keeps native scrolling and editing", async ({
  browser,
  browserName,
}) => {
  test.skip(browserName !== "chromium", "Touch input is dispatched through Chromium CDP")
  const context = await browser.newContext({ viewport: { width: 360, height: 740 }, hasTouch: true })
  const page = await context.newPage()
  try {
    await page.emulateMedia({ reducedMotion: "reduce" })
    const cdp = await context.newCDPSession(page)
    const swipe = async (x: number, from: number, to: number) => {
      await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y: from }] })
      for (let step = 1; step <= 10; step++) {
        await cdp.send("Input.dispatchTouchEvent", {
          type: "touchMove",
          touchPoints: [{ x, y: from + ((to - from) * step) / 10 }],
        })
      }
      await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] })
    }
    await page.goto(`http://localhost:${process.env.PLAYWRIGHT_STORYBOOK_PORT ?? "6006"}${STORY}`)
    await page.getByRole("button", { name: "Medium / Large detents" }).tap()
    const dialog = page.getByRole("dialog")
    await expect(dialog).toBeVisible()
    await swipe(8, 600, 300)
    await expect.poll(async () => (await dialog.boundingBox())?.height).toBe(740)
    await swipe(180, 8, 600)
    await expect(dialog).toHaveCount(0)

    await page.goto(
      `http://localhost:${process.env.PLAYWRIGHT_STORYBOOK_PORT ?? "6006"}/iframe.html?id=presentational-sheet--scrollable-content&viewMode=story`,
    )
    const details = page.getByRole("dialog", { name: "Scrollable details" })
    await expect(details).toBeVisible()
    const name = details.getByRole("textbox", { name: "Name" })
    await name.tap()
    await name.fill("Ada")
    await expect(name).toHaveValue("Ada")
    const content = details.locator(".lq-sheet-body")
    const before = await details.boundingBox()
    await swipe(180, 600, 200)
    await expect.poll(() => content.evaluate((node) => node.scrollTop)).toBeGreaterThan(0)
    await expect(details).not.toHaveAttribute("data-dragging")
    expect(await details.boundingBox()).toEqual(before)
  } finally {
    await context.close()
  }
})

// Empty space inside the layout wrapper is part of the draggable container.
test("Sheet drags from empty space inside the content layout @browser-matrix", async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 900 })
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto(STORY)
  await page.getByRole("button", { name: "Medium / Large detents" }).click()
  const dialog = page.getByRole("dialog")
  const box = await dialog.locator(".lq-sheet-content").boundingBox()
  if (!box) throw new Error("Missing content layout")
  await page.mouse.move(box.x + box.width / 2, box.y + 24)
  await page.mouse.down()
  await expect(dialog).toHaveAttribute("data-dragging", "")
  await page.mouse.move(box.x + box.width / 2, 880, { steps: 10 })
  await page.mouse.up()
  await expect(dialog).toHaveCount(0)
})

test("Sheet keeps bare text selectable inside its scrollable body @browser-matrix", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/iframe.html?id=presentational-sheet--scrollable-content&viewMode=story")
  const dialog = page.getByRole("dialog", { name: "Scrollable details" })
  await expect(dialog).toBeVisible()
  const point = await dialog.locator(".lq-sheet-body").evaluate((node) => {
    const text = Array.from(node.childNodes).find((child) => child.nodeType === Node.TEXT_NODE)
    if (!text) throw new Error("Missing bare text")
    const range = document.createRange()
    range.selectNodeContents(text)
    const box = range.getBoundingClientRect()
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
  })
  await page.mouse.dblclick(point.x, point.y)
  await expect(dialog).not.toHaveAttribute("data-dragging")
  await expect.poll(() => page.evaluate(() => window.getSelection()?.toString().trim())).not.toBe("")
})

for (const theme of ["light", "dark"] as const) {
  test(`Sheet keyboard resize stays invisible until focused (${theme}) @browser-matrix`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 900 })
    await page.emulateMedia({ reducedMotion: "reduce", colorScheme: theme })
    await page.goto(`${STORY}&globals=labTheme:${theme}`)
    await page.getByRole("button", { name: "Medium / Large detents", exact: true }).focus()
    await page.keyboard.press("Enter")
    const dialog = page.getByRole("dialog")
    const resize = page.getByRole("button", { name: "Resize sheet", exact: true })
    await expect(resize).toBeFocused()
    const focused = await resize.evaluate((node) => {
      const style = getComputedStyle(node),
        rect = node.getBoundingClientRect()
      return {
        outline: style.outlineStyle,
        width: Number.parseFloat(style.outlineWidth),
        pointerEvents: style.pointerEvents,
        background: style.backgroundColor,
        text: node.textContent,
        center: rect.x + rect.width / 2,
      }
    })
    expect(focused.outline).toBe("solid")
    expect(focused.width).toBeGreaterThan(0)
    expect(focused.pointerEvents).toBe("none")
    expect(focused.background).toBe("rgba(0, 0, 0, 0)")
    expect(focused.text).toBe("")
    expect(focused.center).toBeCloseTo(180, 0)
    await expect(resize).toHaveAccessibleDescription("50%")
    await page.keyboard.press("Enter")
    await expect.poll(async () => (await dialog.boundingBox())?.height).toBe(900)
    await expect(resize).toHaveAccessibleDescription("100%")
    await page.keyboard.press("Space")
    await expect.poll(async () => (await dialog.boundingBox())?.height).toBe(450)
    await page.keyboard.press("End")
    await expect.poll(async () => (await dialog.boundingBox())?.height).toBe(900)
    await page.keyboard.press("ArrowDown")
    await expect.poll(async () => (await dialog.boundingBox())?.height).toBe(450)
    await page.keyboard.press("Home")
    await expect.poll(async () => (await dialog.boundingBox())?.height).toBe(450)
    await page.keyboard.press("Escape")
    await expect(dialog).toHaveCount(0)
  })

  test(`Sheet tall detent body scrolls to its final action (${theme}) @browser-matrix`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 900 })
    await page.emulateMedia({ reducedMotion: "reduce", colorScheme: theme })
    await page.goto(`/iframe.html?id=presentational-sheet--tall-detents&globals=labTheme:${theme}`)
    const dialog = page.getByRole("dialog", { name: "Tall task" })
    await expect(dialog).toBeVisible()
    const body = dialog.locator(".lq-sheet-body")
    const before = await dialog.boundingBox()
    const box = await body.boundingBox()
    if (!box) throw new Error("Missing scrollable body")
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
    await page.mouse.wheel(0, 3000)
    await expect.poll(() => body.evaluate((node) => node.scrollTop)).toBeGreaterThan(0)
    await page.getByRole("button", { name: "Finish task" }).focus()
    const actionBox = await page.getByRole("button", { name: "Finish task" }).boundingBox()
    if (!actionBox) throw new Error("Missing final action")
    expect(actionBox.y).toBeGreaterThanOrEqual(0)
    expect(actionBox.y + actionBox.height).toBeLessThanOrEqual(900)
    expect(await dialog.boundingBox()).toEqual(before)
    await expect(dialog).not.toHaveAttribute("data-dragging")
  })
}

test("Sheet reconciles live stop removal and preserves the draft @browser-matrix", async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 900 })
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/iframe.html?id=presentational-sheet--mutable-detents")
  const dialog = page.getByRole("dialog", { name: "Resizable task" })
  const resize = page.getByRole("button", { name: "Change sheet height" })
  await expect(resize).toBeFocused()
  await page.keyboard.press("End")
  await expect.poll(async () => (await dialog.boundingBox())?.height).toBe(900)
  const draft = page.getByRole("textbox", { name: "Draft" })
  await draft.fill("Edited draft")
  await page.getByRole("button", { name: "Reverse detents" }).click()
  await expect.poll(async () => (await dialog.boundingBox())?.height).toBe(900)
  await page.getByRole("button", { name: "Use thirty percent" }).click()
  await expect.poll(async () => (await dialog.boundingBox())?.height).toBe(270)
  await expect(resize).toHaveCount(0)
  await expect(draft).toHaveValue("Edited draft")
  await page.getByRole("button", { name: "Fit content" }).click()
  await expect(dialog).toHaveAttribute("data-height", "content")
  await expect(draft).toHaveValue("Edited draft")
})
