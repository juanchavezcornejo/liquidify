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
  await expect(width).toHaveAttribute("aria-valuetext", "Wide")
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

const worldUrl = (theme = "light", args = "") =>
  `/iframe.html?id=controls-table--world&viewMode=story&globals=labTheme:${theme};labBackground:none${args ? `&args=${args}` : ""}`

for (const theme of ["light", "dark"] as const) {
  test(`Table World ${theme} typography and static hover @browser-matrix`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.goto(worldUrl(theme))
    const table = page.getByRole("table", { name: "World" })
    await expect(table).toBeVisible()
    await page.evaluate(() => document.fonts.ready)
    expect(
      await page.locator(".lq-table-overflow").evaluate((element) => element.scrollWidth <= element.clientWidth),
    ).toBe(true)
    if (theme === "dark")
      await expect(table.locator("tbody td").first()).toHaveCSS("border-bottom-color", "rgb(58, 58, 60)")
    const headerHeight = await table.locator("thead tr").evaluate((element) => element.getBoundingClientRect().height)
    const bodyHeight = await table
      .locator("tbody tr")
      .first()
      .evaluate((element) => element.getBoundingClientRect().height)
    // Native table cells and their sortable buttons may round font metrics differently.
    expect(Math.abs(headerHeight - bodyHeight)).toBeLessThan(2)
    const barHeight = await page.locator(".lq-table-bar").evaluate((element) => element.getBoundingClientRect().height)
    expect(barHeight).toBeLessThanOrEqual(bodyHeight + 12)
    const row = table.locator('tbody tr[data-row-id="American Samoa"]')
    const cells = row.locator("td")
    const resting = await row.boundingBox()
    const colors = await table.evaluate((element) => {
      const header = element.querySelector("th")
      const sort = header?.querySelector("button")
      const name = element.querySelector("tbody td .lq-text")
      const body = element.querySelector("tbody td:nth-child(2) .lq-text")
      if (!header || !sort || !name || !body) throw new Error("Missing Table typography elements")
      const probe = document.createElement("span")
      probe.style.color = "var(--lq-color-accent)"
      element.append(probe)
      const accent = getComputedStyle(probe).color
      probe.remove()
      return {
        accent,
        header: getComputedStyle(header).color,
        sort: getComputedStyle(sort).color,
        primary: getComputedStyle(name).color,
        secondary: getComputedStyle(body).color,
        nameWeight: getComputedStyle(name).fontWeight,
        bodyWeight: getComputedStyle(body).fontWeight,
      }
    })
    expect(colors.header).toBe(colors.accent)
    expect(colors.sort).toBe(colors.accent)
    expect(colors.primary).not.toBe(colors.secondary)
    expect(Number(colors.nameWeight)).toBeGreaterThan(Number(colors.bodyWeight))
    expect(colors.bodyWeight).toBe("400")
    expect(
      await table.evaluate((root) =>
        Array.from(root.querySelectorAll("thead .lq-text"), (element) => getComputedStyle(element).fontWeight),
      ),
    ).toEqual(Array(await table.locator("thead .lq-text").count()).fill("600"))
    await row.hover()
    const fills = await row.evaluate((element) =>
      Array.from(element.querySelectorAll("td"), (cell) => getComputedStyle(cell).backgroundColor),
    )
    expect(new Set(fills).size).toBe(1)
    expect(fills[0]).not.toBe("rgba(0, 0, 0, 0)")
    expect(
      await cells.first().evaluate((element) => parseFloat(getComputedStyle(element).borderStartStartRadius)),
    ).toBeGreaterThan(0)
    expect(
      await cells.last().evaluate((element) => parseFloat(getComputedStyle(element).borderStartEndRadius)),
    ).toBeGreaterThan(0)
    expect(await row.boundingBox()).toEqual(resting)
    await expect(row).not.toHaveAttribute("tabindex")
    await expect(row).not.toHaveAttribute("data-selected")
    expect(await row.evaluate((element) => getComputedStyle(element).cursor)).not.toBe("pointer")
    await expect(page.locator(".lq-table-container")).toHaveScreenshot(`table-world-${theme}.png`, {
      animations: "disabled",
      maxDiffPixelRatio: 0.002,
      maxDiffPixels: 50,
    })
    await row.click()
    await page.keyboard.press("Enter")
    await expect(row).not.toHaveAttribute("data-selected")
    await page.getByRole("button", { name: "Share countries" }).click()
    await expect(page.getByRole("status")).toHaveText("Share countries requested")
    await page.getByRole("button", { name: "Name", exact: true }).click()
    await expect(table.locator("th").first()).toHaveAttribute("aria-sort", "descending")
    await expect(table.locator(".lq-table-sort .lq-text").first()).toHaveCSS("font-weight", "600")
    await expect(table.locator("tbody tr").first()).toHaveAttribute("data-row-id", "Antarctica")
  })
}

test("Table title/actions wrap, align and remain outside local scrolling @browser-matrix", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(worldUrl("light", "title:Countries around the world with a deliberately long title;variant:inset"))
  const bar = page.locator(".lq-table-bar")
  const title = page.locator(".lq-table-title")
  const center = page.locator(".lq-table-actions-center")
  const end = page.locator(".lq-table-actions-end")
  await expect(bar).toBeVisible()
  const boxes = await Promise.all([title, center, end].map((locator) => locator.boundingBox()))
  const [titleBox, centerBox, endBox] = boxes
  if (!titleBox || !centerBox || !endBox) throw new Error("Missing top-bar layout")
  expect(centerBox.y).toBeGreaterThanOrEqual(titleBox.y + titleBox.height)
  expect(endBox.y).toBeGreaterThanOrEqual(centerBox.y + centerBox.height)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  const padding = await bar.evaluate((element) => getComputedStyle(element).paddingInlineStart)
  expect(
    await page
      .locator("tbody td")
      .first()
      .evaluate((element) => getComputedStyle(element).paddingInlineStart),
  ).toBe(padding)
  const before = await bar.boundingBox()
  const overflow = page.locator(".lq-table-overflow")
  await overflow.evaluate((element) => {
    element.scrollLeft = element.scrollWidth
  })
  expect(await overflow.evaluate((element) => element.scrollLeft)).toBeGreaterThan(0)
  expect(await bar.boundingBox()).toEqual(before)
  await page.evaluate(() => {
    document.documentElement.style.fontSize = "200%"
  })
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await expect(page.getByRole("button", { name: "More actions" })).toBeVisible()
})

test("Table uses logical action positions and responds to accent changes @browser-matrix", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto(worldUrl("light", "dir:rtl"))
  const title = await page.locator(".lq-table-title").boundingBox()
  const center = await page.locator(".lq-table-actions-center").boundingBox()
  const end = await page.locator(".lq-table-actions-end").boundingBox()
  if (!title || !center || !end) throw new Error("Missing RTL top-bar layout")
  expect(title.x).toBeGreaterThan(center.x)
  expect(center.x).toBeGreaterThan(end.x)
  const container = page.locator(".lq-table-container")
  await container.evaluate((element) =>
    (element as HTMLElement).style.setProperty("--lq-color-accent", "rgb(175, 82, 222)"),
  )
  await expect(page.locator(".lq-table thead th").first()).toHaveCSS("color", "rgb(175, 82, 222)")
  await expect(page.locator(".lq-table-sort").first()).toHaveCSS("color", "rgb(175, 82, 222)")
  await expect(container).toHaveScreenshot("table-world-rtl.png", {
    animations: "disabled",
    maxDiffPixelRatio: 0.002,
    maxDiffPixels: 50,
  })
})

test("Table does not retain hover on touch @browser-matrix", async ({ browser, browserName }) => {
  test.skip(browserName === "firefox", "Firefox does not emulate a touch-only viewport.")
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    baseURL: `http://localhost:${process.env.PLAYWRIGHT_STORYBOOK_PORT ?? "6006"}`,
  })
  try {
    const page = await context.newPage()
    await page.goto(worldUrl("light", "hoverEffect:lift"))
    const cell = page.locator(".lq-table tbody td").first()
    await expect(cell).toBeVisible()
    const targets = page.locator(".lq-table-sort, .lq-table-bar button")
    for (const target of await targets.all()) {
      expect(await target.evaluate((element) => element.getBoundingClientRect().height)).toBeGreaterThanOrEqual(44)
    }
    await expect(page.getByTestId("table-hover-observation")).toHaveText("Pointer outside rows")
    const before = await cell.evaluate((element) => getComputedStyle(element).backgroundColor)
    await cell.tap()
    expect(await cell.evaluate((element) => getComputedStyle(element).backgroundColor)).toBe(before)
    await expect(page.locator(".lq-table tbody tr").first()).not.toHaveAttribute("data-selected")
    await expect(page.locator(".lq-table tbody tr").first()).toHaveCSS("transform", "none")
    await expect(page.getByTestId("table-hover-observation")).toHaveText("Pointer outside rows")
  } finally {
    await context.close()
  }
})

test("Table selected and drop-target states take precedence over hover @browser-matrix", async ({ page }) => {
  await page.goto("/iframe.html?id=controls-table--interactive&viewMode=story")
  for (const effect of ["highlight", "lift", "false"]) {
    await page
      .locator(".lq-table")
      .evaluate((element, value) => element.setAttribute("data-hover-effect", value), effect)
    const row = page.locator('tr[data-row-id="a"]')
    await page.getByRole("checkbox", { name: "Select Ada", exact: true }).check()
    await page.mouse.move(0, 0)
    const selected = await row
      .locator("td")
      .first()
      .evaluate((element) => getComputedStyle(element).backgroundColor)
    await row.hover()
    await expect(row).toHaveCSS("transform", "none")
    await expect
      .poll(() =>
        row.evaluate((element) => getComputedStyle(element.firstElementChild ?? element, "::after").boxShadow),
      )
      .toBe("none")
    expect(
      await row
        .locator("td")
        .first()
        .evaluate((element) => getComputedStyle(element).backgroundColor),
    ).toBe(selected)
    await page.getByRole("checkbox", { name: "Select Ada", exact: true }).uncheck()
    for (const position of ["before", "after", "on"]) {
      await row.evaluate((element, value) => element.setAttribute("data-drop-position", value), position)
      await row.hover()
      await expect(row).toHaveCSS("transform", "none")
      await expect
        .poll(() =>
          row.evaluate((element) => getComputedStyle(element.firstElementChild ?? element, "::after").boxShadow),
        )
        .toBe("none")
      expect(
        await row
          .locator("td")
          .first()
          .evaluate((element) => getComputedStyle(element).backgroundColor),
      ).toBe("rgba(0, 0, 0, 0)")
      if (position === "on")
        expect(await row.evaluate((element) => getComputedStyle(element).outlineStyle)).toBe("solid")
      else
        expect(
          await row
            .locator("td")
            .first()
            .evaluate((element) => getComputedStyle(element).boxShadow),
        ).not.toBe("none")
    }
    await row.evaluate((element) => element.removeAttribute("data-drop-position"))
  }
})

for (const effect of ["highlight", "disabled", "lift"] as const) {
  test(`Table ${effect} effect and independent observation @browser-matrix`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.emulateMedia({ reducedMotion: "no-preference" })
    await page.goto(worldUrl("light", `hoverEffect:${effect}`))
    const table = page.locator(".lq-table")
    await expect(table).toHaveAttribute("data-hover-effect", effect === "disabled" ? "false" : effect)
    await page.evaluate(() => document.fonts.ready)
    const row = table.locator("tbody tr").first()
    const next = table.locator("tbody tr").nth(1)
    const metrics = () =>
      page.locator(".lq-table-overflow").evaluate((element) => ({
        width: element.scrollWidth,
        height: element.scrollHeight,
        clientWidth: element.clientWidth,
        clientHeight: element.clientHeight,
      }))
    const before = await metrics()
    const nextBounds = await next.boundingBox()
    const resting = await row.boundingBox()
    const cellWidth = await row
      .locator("td")
      .evaluateAll((cells) => cells.reduce((width, cell) => width + cell.getBoundingClientRect().width, 0))
    expect(Math.abs(cellWidth - (resting?.width ?? 0))).toBeLessThan(1)
    await row.locator("td").first().hover()
    await expect(page.getByTestId("table-hover-observation")).toHaveText("Pointer over Afghanistan")
    await row.locator("td").nth(1).hover()
    await expect(page.getByTestId("table-hover-observation")).toHaveText("Pointer over Afghanistan")
    if (effect === "lift") {
      await expect
        .poll(() => row.evaluate((element) => getComputedStyle(element).transform))
        .toMatch(/^matrix\(1, 0, 0, 1\.0[1-9]/)
      await expect
        .poll(() =>
          row.evaluate((element) => getComputedStyle(element.firstElementChild ?? element, "::after").boxShadow),
        )
        .not.toBe("none")
    } else {
      await expect(row).toHaveCSS("transform", "none")
      await expect
        .poll(() =>
          row.evaluate((element) => getComputedStyle(element.firstElementChild ?? element, "::after").boxShadow),
        )
        .toBe("none")
      expect(await row.boundingBox()).toEqual(resting)
    }
    if (effect === "disabled") {
      await expect(row.locator("td").first()).toHaveCSS("background-color", "rgba(0, 0, 0, 0)")
      await expect(row.locator("td").first()).not.toHaveCSS("border-bottom-color", "rgba(0, 0, 0, 0)")
    } else {
      await expect(row.locator("td").first()).not.toHaveCSS("background-color", "rgba(0, 0, 0, 0)")
    }
    expect(await metrics()).toEqual(before)
    expect(await next.boundingBox()).toEqual(nextBounds)
    await expect(row).not.toHaveAttribute("tabindex")
    await expect(row).not.toHaveAttribute("data-selected")
    await table.locator("tbody tr").last().hover()
    await expect(page.getByTestId("table-hover-observation")).toHaveText("Pointer over Antarctica")
    if (effect === "lift") {
      await expect
        .poll(() =>
          table
            .locator("tbody tr")
            .last()
            .evaluate((element) => getComputedStyle(element.firstElementChild ?? element, "::after").boxShadow),
        )
        .not.toBe("none")
      await expect(page.locator(".lq-table-container")).toHaveScreenshot("table-world-lift.png", {
        maxDiffPixelRatio: 0.002,
        animations: "disabled",
        maxDiffPixels: 50,
      })
      await page.emulateMedia({ reducedMotion: "reduce" })
      await expect(table.locator("tbody tr").last()).toHaveCSS("transform", "none")
      await expect(table.locator("tbody tr").last()).toHaveCSS("transition-duration", "0s")
      await expect
        .poll(() =>
          table
            .locator("tbody tr")
            .last()
            .evaluate((element) => getComputedStyle(element.firstElementChild ?? element, "::after").boxShadow),
        )
        .not.toBe("none")
    }
    expect(await metrics()).toEqual(before)
    await page.getByRole("button", { name: "About countries" }).hover()
    await expect(page.getByTestId("table-hover-observation")).toHaveText("Pointer outside rows")
  })
}

test("Table lift handles narrow RTL scrolling, dark mode and text zoom @browser-matrix", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(worldUrl("dark", "hoverEffect:lift;dir:rtl"))
  const overflow = page.locator(".lq-table-overflow")
  const row = page.locator(".lq-table tbody tr").last()
  const size = await overflow.evaluate((element) => ({ width: element.scrollWidth, height: element.scrollHeight }))
  await row.locator("td").first().hover()
  await expect
    .poll(() => row.evaluate((element) => getComputedStyle(element.firstElementChild ?? element, "::after").boxShadow))
    .not.toBe("none")
  expect(await overflow.evaluate((element) => ({ width: element.scrollWidth, height: element.scrollHeight }))).toEqual(
    size,
  )
  await overflow.evaluate((element) => {
    element.scrollLeft = -element.scrollWidth
  })
  await expect(row.locator("td").last()).toBeVisible()
  await page.evaluate(() => {
    document.documentElement.style.fontSize = "200%"
  })
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  await page.emulateMedia({ forcedColors: "active" })
  const sort = page.getByRole("button", { name: "Name", exact: true })
  await sort.focus()
  await expect(sort).toBeFocused()
  await expect(sort).not.toHaveCSS("outline-style", "none")
})

test("row collapse retains ID selection and remounts caller cell state (L-008) @browser-matrix", async ({
  page,
}, testInfo) => {
  await page.goto("/iframe.html?id=controls-table--row-lifecycle&viewMode=story")
  const draft = page.getByRole("button", { name: "Draft local 0" })
  await draft.click()
  const edited = page.getByRole("button", { name: "Draft local 1" })
  await edited.focus()
  await page.getByRole("button", { name: "External collapse" }).evaluate((node) => (node as HTMLButtonElement).click())
  await expect(edited).toHaveCount(0)
  // Observe the native removal destination without inventing a new table focus policy.
  await testInfo.attach("focus-after-external-collapse", {
    body: JSON.stringify(
      await page.evaluate(() => ({
        tag: document.activeElement?.tagName,
        text: document.activeElement?.textContent?.slice(0, 160),
      })),
    ),
    contentType: "application/json",
  })
  await page.getByRole("button", { name: "Expand Ada" }).click()
  await expect(page.getByRole("button", { name: "Draft local 0" })).toBeVisible()
  await expect(page.getByRole("checkbox", { name: "Select Draft" })).toBeChecked()
})
