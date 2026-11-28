import { expect, test } from "@playwright/test"

const url = "/iframe.html?id=tests-table-regressions--dynamic-moves&viewMode=story"

test("removed move sources cancel the whole keyboard operation @browser-matrix", async ({ page }) => {
  await page.goto(url)
  await page.getByRole("button", { name: "Move Ada", exact: true }).focus()
  await page.keyboard.press("Enter")
  await expect(page.getByRole("button", { name: "Drop before Cy" })).toBeVisible()
  await page.getByRole("button", { name: "Remove Bo", exact: true }).click()
  await expect(page.getByRole("button", { name: "Drop before Cy" })).toHaveCount(0)
  await expect(page.locator(".lq-table-status")).toHaveText("Drop could not be completed.")
  await page.getByRole("button", { name: "Restore rows", exact: true }).click()
  await expect(page.getByRole("button", { name: "Drop before Cy" })).toHaveCount(0)
  await expect(page.getByRole("status", { name: "Drop count" })).toHaveText("0")
  await page.getByRole("button", { name: "Move Ada", exact: true }).click()
  await page.getByRole("button", { name: "Drop before Cy" }).click()
  await expect(page.getByRole("status", { name: "Drop count" })).toHaveText("1")
})

test("cancelled native DOM transfer stays internal until dragend @browser-matrix", async ({ page }) => {
  await page.goto(url)
  const transfer = await page.evaluateHandle(() => new DataTransfer())
  await page.locator('tr[data-row-id="a"]').dispatchEvent("dragstart", { dataTransfer: transfer })
  await page.getByRole("button", { name: "Remove Bo", exact: true }).click()
  await page.getByRole("button", { name: "Restore rows", exact: true }).click()
  const target = page.locator('tr[data-row-id="c"]')
  await target.dispatchEvent("drop", { dataTransfer: transfer })
  await expect(page.getByRole("status", { name: "Drop count" })).toHaveText("0")
  await target.dispatchEvent("dragend", { dataTransfer: transfer })
  await target.dispatchEvent("drop", { dataTransfer: transfer })
  await expect(page.getByRole("status", { name: "Drop count" })).toHaveText("1")
})

test("source removal releases active touch capture without a drop", async ({ browser, browserName }) => {
  test.skip(browserName !== "chromium", "Chromium CDP supplies native touch movement.")
  const context = await browser.newContext({
    viewport: { width: 1024, height: 900 },
    hasTouch: true,
    isMobile: true,
    baseURL: `http://localhost:${process.env.PLAYWRIGHT_STORYBOOK_PORT ?? "6006"}`,
  })
  try {
    const page = await context.newPage()
    await page.goto(url)
    const handle = page.getByRole("button", { name: "Move Ada", exact: true })
    await handle.scrollIntoViewIfNeeded()
    const box = await handle.boundingBox()
    if (!box) throw new Error("Missing move handle")
    const session = await context.newCDPSession(page)
    const point = { x: box.x + box.width / 2, y: box.y + box.height / 2 }
    await session.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [point] })
    await page
      .getByRole("button", { name: "Remove Bo", exact: true })
      .evaluate((element) => (element as HTMLButtonElement).click())
    await session.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [{ x: point.x, y: point.y + 80 }],
    })
    await session.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] })
    await expect(page.getByRole("status", { name: "Drop count" })).toHaveText("0")
    await expect(page.getByRole("button", { name: "Drop before Cy" })).toHaveCount(0)
    await expect(page.locator(".lq-table-status")).toHaveText("Drop could not be completed.")
  } finally {
    await context.close()
  }
})
