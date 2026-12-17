import { expect, test } from "@playwright/test"

const url = "/iframe.html?id=templates-navigation-split-view--both-bars-without-sidebar-morphing-actions&viewMode=story"

for (const width of [390, 1280]) {
  test(`library bar actions work without enlarging the bars at ${width}px @browser-matrix`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 })
    await page.goto(url)
    const top = page.getByRole("banner", { name: "Top bar" })
    const bottom = page.getByRole("contentinfo", { name: "Bottom bar" })
    await expect(page.getByRole("heading", { name: "Your collection" })).toBeVisible()
    await expect(page.getByRole("navigation", { name: "Library sidebar" })).toHaveCount(0)
    await expect(bottom.getByRole("searchbox", { name: "Search library from bottom bar" })).toBeVisible()
    const initial = await Promise.all([top.boundingBox(), bottom.boundingBox()])
    for (const [bar, label] of [
      [top, "Top bar actions"],
      [bottom, "Bottom bar actions"],
    ] as const) {
      const group = bar.getByRole("group", { name: label, exact: true })
      await group.getByRole("button", { name: "Expand actions", exact: true }).click()
      await expect(group).toHaveAttribute("data-morph-animating", "false")
      const bounds = await group.getByRole("button").evaluateAll((nodes) =>
        nodes.map((node) => {
          const r = node.getBoundingClientRect()
          return { x: r.x, right: r.right, y: r.y, bottom: r.bottom }
        }),
      )
      expect(bounds).toHaveLength(3)
      for (const r of bounds) {
        expect(r.x).toBeGreaterThanOrEqual(0)
        expect(r.right).toBeLessThanOrEqual(width)
        expect(r.y).toBeGreaterThanOrEqual(0)
        expect(r.bottom).toBeLessThanOrEqual(844)
      }
      const current = await Promise.all([top.boundingBox(), bottom.boundingBox()])
      expect(current).toEqual(initial)
      await page.screenshot({ path: test.info().outputPath(`${label}-${width}.png`) })
      await group.getByRole("button", { name: "Close actions", exact: true }).press("Escape")
    }
    await top.getByRole("button", { name: "Expand actions", exact: true }).click()
    await top.getByRole("button", { name: "Reverse book order" }).click()
    await expect(page.locator(".lq-reading-book").first()).toContainText("Notes on belonging")
    await top.getByRole("button", { name: "Expand actions", exact: true }).click()
    await top.getByRole("button", { name: "Search books" }).click()
    const search = top.getByRole("searchbox", { name: "Search library", exact: true })
    await expect(search).toBeFocused()
    await search.fill("noticing")
    await expect(page.locator(".lq-reading-book")).toHaveCount(1)
    await bottom.getByRole("button", { name: "Expand actions", exact: true }).click()
    await bottom.getByRole("button", { name: "Done", exact: true }).click()
    await expect(page.locator(".lq-reading-book")).toHaveCount(12)
    await bottom.getByRole("button", { name: "Expand actions", exact: true }).click()
    await bottom.getByRole("button", { name: "Show saved books", exact: true }).click()
    await expect(page.getByRole("heading", { name: "Saved books", exact: true })).toBeVisible()
    await expect(page.locator(".lq-reading-book")).toHaveCount(2)
    await page.getByRole("button", { name: "Read A quieter kind of life by James Hollis", exact: true }).click()
    await top.getByRole("button", { name: "Expand actions", exact: true }).click()
    await top.getByRole("button", { name: "Remove from saved", exact: true }).click()
    await top.getByRole("button", { name: "Expand actions", exact: true }).click()
    await expect(top.getByRole("button", { name: "Save book", exact: true })).toBeVisible()
    await top.getByRole("button", { name: "Close actions", exact: true }).press("Escape")
    await bottom.getByRole("button", { name: "Expand actions", exact: true }).click()
    await bottom.getByRole("button", { name: "Done", exact: true }).click()
    await expect(page.locator(".lq-reading-book")).toHaveCount(1)
  })
}

test("expanded actions suspend minimization while content scrolls @browser-matrix", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(url)
  const top = page.getByRole("banner", { name: "Top bar" })
  const trigger = top.getByRole("button", { name: "Expand actions", exact: true })
  await trigger.click()
  const main = page.getByRole("main")
  await main.focus()
  await main.evaluate(async (node) => {
    const scrolled = new Promise((resolve) => node.addEventListener("scroll", resolve, { once: true }))
    node.scrollTop = 250
    await scrolled
  })
  await expect(page.locator(".lq-adaptive-app")).toHaveAttribute("data-scroll-state", "expanded")
  await expect(top.getByRole("button", { name: "Close actions", exact: true })).toBeInViewport()
  await expect(page.getByRole("button", { name: "Reverse book order" })).toBeInViewport()
})
