import { expect, test } from "@playwright/test"

for (const width of [390, 1280]) {
  test(`both bar comparisons remain usable at ${width}px @browser-matrix`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await page.goto("/iframe.html?id=templates-navigation-split-view--both-bars-action-comparison&viewMode=story")
    const bars = [page.getByRole("banner", { name: "Top bar" }), page.getByRole("contentinfo", { name: "Bottom bar" })]
    for (const bar of bars) {
      await expect(bar).toBeVisible()
      await expect(bar.getByRole("group", { name: /^(top|bottom) (stack|row) actions$/ })).toHaveCount(4)
      for (const arrangement of ["stack", "row"]) {
        for (const side of ["top", "bottom"]) {
          const group = bar.getByRole("group", { name: `${side} ${arrangement} actions`, exact: true })
          const trigger = group.getByRole("button", { name: "Expand actions", exact: true })
          await trigger.scrollIntoViewIfNeeded()
          const before = await trigger.boundingBox()
          if (!before) throw new Error("Missing trigger")
          await trigger.click()
          await expect(group).toHaveAttribute("data-morph-animating", "false")
          await expect(group.getByRole("button")).toHaveCount(3)
          const close = group.getByRole("button", { name: "Close actions", exact: true })
          const after = await close.boundingBox()
          if (!after) throw new Error("Missing close button")
          expect(Math.abs(after.y - before.y)).toBeLessThan(1)
          const bounds = await group.getByRole("button").evaluateAll((nodes) =>
            nodes.map((node) => {
              const r = node.getBoundingClientRect()
              return { left: r.left, right: r.right, top: r.top, bottom: r.bottom }
            }),
          )
          const barBounds = await bar.boundingBox()
          if (!barBounds) throw new Error("Missing bar")
          for (const r of bounds) {
            expect(r.left).toBeGreaterThanOrEqual(0)
            expect(r.right).toBeLessThanOrEqual(width)
            expect(r.top).toBeGreaterThanOrEqual(barBounds.y)
            expect(r.bottom).toBeLessThanOrEqual(barBounds.y + barBounds.height)
          }
          await group.getByRole("button", { name: "Save", exact: true }).click()
          await expect(trigger).toBeFocused()
          await expect(group).toHaveAttribute("data-morph-animating", "false")
        }
      }
    }
    const main = page.getByRole("main", { name: "Actions in both bars" })
    const positions = await Promise.all(bars.map((bar) => bar.boundingBox()))
    const readingBounds = await main.boundingBox()
    const [topBounds, bottomBounds] = positions
    if (!readingBounds || !topBounds || !bottomBounds) throw new Error("Missing layout bounds")
    expect(readingBounds.y).toBeGreaterThanOrEqual(topBounds.y + topBounds.height)
    expect(readingBounds.y + readingBounds.height).toBeLessThanOrEqual(bottomBounds.y)
    expect(readingBounds.height).toBeGreaterThan(0)
    await main.evaluate(async (node) => {
      const scrolled = new Promise((resolve) => node.addEventListener("scroll", resolve, { once: true }))
      node.scrollTop = 500
      await scrolled
    })
    for (const [index, bar] of bars.entries()) expect(await bar.boundingBox()).toEqual(positions[index])
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
    await page.screenshot({ path: test.info().outputPath(`both-bars-${width}.png`) })
  })
}

test("top and bottom comparisons expand independently @browser-matrix", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto("/iframe.html?id=templates-navigation-split-view--both-bars-action-comparison&viewMode=story")
  const top = page
    .getByRole("banner", { name: "Top bar" })
    .getByRole("group", { name: "bottom row actions", exact: true })
  const bottom = page
    .getByRole("contentinfo", { name: "Bottom bar" })
    .getByRole("group", { name: "top stack actions", exact: true })
  for (const group of [top, bottom]) {
    await group.getByRole("button", { name: "Expand actions" }).click()
    await expect(group).toHaveAttribute("data-morph-animating", "false")
  }
  await top.getByRole("button", { name: "Save", exact: true }).click()
  await expect(bottom.getByRole("button", { name: "Close actions" })).toHaveAttribute("aria-expanded", "true")
  await bottom.getByRole("button", { name: "Save", exact: true }).focus()
  await page.keyboard.press("Escape")
  await expect(bottom.getByRole("button", { name: "Expand actions" })).toBeFocused()
})
