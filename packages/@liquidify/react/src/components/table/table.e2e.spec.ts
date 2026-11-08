import { expect, test } from "@playwright/test"
import { expectForcedColorsFocusRing } from "../../test-utils/forced-colors"

test("Table semantic composition and local overflow @browser-matrix", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/iframe.html?id=controls-table--default&viewMode=story")
  await expect(page.getByRole("table", { name: "Results" })).toBeVisible()
  await expect(page.getByRole("columnheader")).toHaveCount(2)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
})
test("Table selection, hierarchy, customization and accessible move @browser-matrix", async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 })
  await page.goto("/iframe.html?id=controls-table--interactive&viewMode=story")
  await page.getByRole("checkbox", { name: "Select Ada", exact: true }).check()
  await page.getByRole("button", { name: "Expand Ada" }).click()
  await expect(page.getByRole("checkbox", { name: "Select Draft" })).toBeVisible()
  await page.getByRole("checkbox", { name: "Select Draft" }).check()
  await page.getByRole("button", { name: "Collapse Ada" }).click()
  await page.getByRole("button", { name: "Expand Ada" }).click()
  await expect(page.getByRole("checkbox", { name: "Select Draft" })).toBeChecked()
  await page.getByText("Columns", { exact: true }).click()
  const width = page.getByRole("slider", { name: "Width of Name" })
  await width.focus()
  await page.keyboard.press("ArrowRight")
  await expect(width).toHaveAttribute("aria-valuetext", "wide")
  await page.getByRole("button", { name: "Move Ada", exact: true }).click()
  await expect(page.getByRole("button", { name: "Drop on Draft" })).toBeDisabled()
  await page.getByRole("button", { name: "Drop after Bo" }).click()
  await expect(page.getByRole("status")).toContainText("Drop completed.")
})
test("Table real touch drag targets a row boundary", async ({ browser, browserName }) => {
  test.skip(
    browserName !== "chromium",
    "Chromium CDP supplies real touch-move input; other engines run the shared behavior matrix.",
  )
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    baseURL: `http://localhost:${process.env.PLAYWRIGHT_STORYBOOK_PORT ?? "6006"}`,
  })
  const page = await context.newPage()
  await page.goto("/iframe.html?id=controls-table--interactive&viewMode=story")
  const handle = page.getByRole("button", { name: "Move Ada", exact: true })
  await expect(handle).toBeVisible()
  await handle.scrollIntoViewIfNeeded()
  const source = await handle.boundingBox()
  if (!source) throw new Error("Missing touch source")
  const session = await context.newCDPSession(page)
  await session.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ x: source.x + source.width / 2, y: source.y + source.height / 2 }],
  })
  await expect(page.getByRole("status")).toContainText("Choose a destination")
  const target = page.locator('tr[data-row-id="b"]')
  const box = await target.boundingBox()
  if (!box) throw new Error("Missing touch destination")
  await session.send("Input.dispatchTouchEvent", {
    type: "touchMove",
    touchPoints: [{ x: 100, y: box.y + box.height - 3 }],
  })
  await expect(target).toHaveAttribute("data-drop-position", "after")
  await session.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] })
  await expect(page.getByRole("status")).toContainText("Drop completed.")
  await context.close()
})

test("Table retains forced-colors focus", async ({ page }) => {
  await page.goto("/iframe.html?id=controls-table--interactive&viewMode=story")
  await expectForcedColorsFocusRing(page, page.getByRole("checkbox", { name: "Select Ada", exact: true }))
})
for (const state of ["focused", "disabled"] as const) {
  test(`Table ${state} @visual`, async ({ page }) => {
    await page.setViewportSize({ width: 640, height: 600 })
    await page.emulateMedia({ reducedMotion: "reduce", colorScheme: "light" })
    await page.goto("/iframe.html?id=controls-table--disabled-rows&viewMode=story")
    const control = page.getByRole("checkbox", { name: state === "disabled" ? "Select Bo" : "Select Ada", exact: true })
    if (state === "disabled") await expect(control).toBeDisabled()
    else {
      await page.keyboard.press("Tab")
      await control.focus()
      await expect(control).toBeFocused()
    }
    await expect(page.locator(".lq-table-overflow")).toHaveScreenshot(`table-${state}.png`, {
      maxDiffPixelRatio: 0.002,
      maxDiffPixels: 50,
    })
  })
}
