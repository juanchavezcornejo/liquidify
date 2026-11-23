import { expect, test } from "@playwright/test"

const interactions = "/iframe.html?id=shared-p2-overlays--interactions&viewMode=story"

test.describe("Context verification", () => {
  for (const direction of ["ltr", "rtl"] as const) {
    test(`PageControl scrubbing follows the actual dots in ${direction}`, { tag: "@browser-matrix" }, async ({
      page,
    }) => {
      await page.goto(interactions)
      await page.evaluate((dir) => {
        document.documentElement.dir = dir
      }, direction)
      const dots = page.getByRole("tablist", { name: "Scrub pages" }).getByRole("tab")
      const first = await dots.first().boundingBox()
      const last = await dots.last().boundingBox()
      if (first === null || last === null) throw new Error("Expected page dots")
      expect(direction === "rtl" ? first.x > last.x : first.x < last.x).toBe(true)
      await page.mouse.move(first.x + first.width / 2, first.y + first.height / 2)
      await page.mouse.down()
      await page.mouse.move(last.x + last.width / 2, last.y + last.height / 2, { steps: 8 })
      await expect(page.getByTestId("p2-page-value")).toHaveText("3")
      await page.mouse.up()
      await expect(page.getByRole("tablist", { name: "Scrub pages" })).not.toHaveAttribute("data-interacting")
    })
  }

  test("native Tab keeps outside focus throughout a Popover animated exit", { tag: "@browser-matrix" }, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" })
    await page.goto("/iframe.html?id=presentational-popover--default&viewMode=story")
    const trigger = page.getByRole("button", { name: "Bottom", exact: true })
    await trigger.click()
    const panel = page.getByRole("dialog")
    await expect(panel).toBeVisible()
    await panel.evaluate((node) => {
      const inside = document.createElement("button")
      inside.type = "button"
      inside.textContent = "Context inside"
      node.append(inside)
      const outside = document.createElement("button")
      outside.type = "button"
      // Explicitly include this fixture target in Safari's keyboard sequence.
      outside.tabIndex = 0
      outside.textContent = "Context outside"
      document.body.append(outside)
    })
    await page.getByRole("button", { name: "Context inside", exact: true }).focus()
    await page.keyboard.press("Tab")
    const outside = page.getByRole("button", { name: "Context outside", exact: true })
    await expect(outside).toBeFocused()
    await expect(page.locator(".lq-popover")).toHaveCount(0)
    await expect(outside).toBeFocused()
  })

  test("native touch cancellation releases PageControl and restores Sheet's resting detent", {
    tag: "@browser-matrix",
  }, async ({ browser, browserName, baseURL }) => {
    test.skip(
      browserName !== "chromium",
      "Real touch cancellation uses Chromium CDP; WebKit device touch remains a manual check",
    )
    if (baseURL === undefined) throw new Error("Expected the current Storybook base URL")
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true })
    const page = await context.newPage()
    try {
      const cdp = await context.newCDPSession(page)
      await page.emulateMedia({ reducedMotion: "reduce" })
      await page.goto(baseURL + interactions)
      const dots = page.getByRole("tablist", { name: "Scrub pages" }).getByRole("tab")
      const first = await dots.first().boundingBox()
      const last = await dots.last().boundingBox()
      if (first === null || last === null) throw new Error("Expected touch page dots")
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchStart",
        touchPoints: [{ x: first.x + first.width / 2, y: first.y + first.height / 2 }],
      })
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchMove",
        touchPoints: [{ x: last.x + last.width / 2, y: last.y + last.height / 2 }],
      })
      await expect(page.getByTestId("p2-page-value")).toHaveText("3")
      await cdp.send("Input.dispatchTouchEvent", { type: "touchCancel", touchPoints: [] })
      await expect(page.getByRole("tablist", { name: "Scrub pages" })).not.toHaveAttribute("data-interacting")
      await page.mouse.move(first.x + first.width / 2, first.y + first.height / 2)
      await expect(page.getByTestId("p2-page-value")).toHaveText("3")

      await page.goto(`${baseURL}/iframe.html?id=presentational-sheet--default&viewMode=story`)
      await page.getByRole("button", { name: "Medium / Large detents", exact: true }).tap()
      const sheet = page.getByRole("dialog", { name: "Medium / Large detents", exact: true })
      const handle = await page.locator(".lq-sheet-handle").boundingBox()
      if (handle === null) throw new Error("Expected the sheet handle")
      const point = { x: handle.x + handle.width / 2, y: handle.y + handle.height / 2 }
      await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [point] })
      await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ ...point, y: point.y - 80 }] })
      await expect(sheet).toHaveAttribute("data-dragging")
      await expect
        .poll(() => sheet.evaluate((node) => (node as HTMLElement).style.getPropertyValue("--lq-sheet-height")))
        .not.toBe("50dvh")
      await cdp.send("Input.dispatchTouchEvent", { type: "touchCancel", touchPoints: [] })
      await expect(sheet).not.toHaveAttribute("data-dragging")
      await expect
        .poll(() => sheet.evaluate((node) => (node as HTMLElement).style.getPropertyValue("--lq-sheet-height")))
        .toBe("50dvh")
      await expect(sheet).toBeVisible()
    } finally {
      await context.close()
    }
  })
})
