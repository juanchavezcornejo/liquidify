/* biome-ignore-all lint/style/noNonNullAssertion: visible geometry is asserted before use */
import { expect, test } from "@playwright/test"

test("render slots update and empty results remove their regions @browser-matrix", async ({ page }) => {
  await page.goto("/iframe.html?id=templates-lq-bar-layout--render-functions&viewMode=story")
  await expect(page.getByRole("searchbox")).toBeVisible()
  await expect(page.getByRole("navigation")).toBeVisible()
  await page.getByRole("button", { name: "Hide slots" }).click()
  await expect(page.locator(".lq-bar-layout-center, .lq-bar-layout-sidebar")).toHaveCount(0)
  await page.getByRole("button", { name: "Show slots" }).click()
  await expect(page.getByRole("searchbox")).toBeVisible()
  await expect(page.getByRole("navigation")).toBeVisible()
})

test("permutations use library buttons and editable rounded search centers @browser-matrix", async ({ page }) => {
  await page.goto("/iframe.html?id=templates-lq-bar-permutations--all&viewMode=story")
  await expect(page.locator(".lq-bar-layout[data-lq-visual-debug=true]")).toHaveCount(128)
  await expect(page.getByRole("searchbox")).toHaveCount(64)
  await expect(page.locator(".lq-bar-permutations button:not(.lq-button)")).toHaveCount(0)
  const search = page.getByRole("searchbox").first()
  await search.fill("Library")
  await expect(search).toHaveValue("Library")
  await page.getByRole("button", { name: "Clear search", exact: true }).click()
  await expect(search).toHaveValue("")
})

test("balanced center and reachable sides at compact and wide widths @browser-matrix", async ({ page }) => {
  for (const width of [320, 1024]) {
    for (const story of ["three-slots", "growing-center"]) {
      await page.setViewportSize({ width, height: 600 })
      await page.goto(`/iframe.html?id=templates-lq-bar-layout--${story}&viewMode=story`)
      const bar = page.locator(".lq-bar-layout")
      await expect(bar).toBeVisible()
      const bounds = await bar.boundingBox()
      const center = await page.locator(".lq-bar-layout-center").boundingBox()
      if (!bounds || !center) throw new Error("Bar and center must have visible bounds")
      if (story === "growing-center") {
        const start = (await page.locator(".lq-bar-layout-start").boundingBox())!
        const end = (await page.locator(".lq-bar-layout-end").boundingBox())!
        expect(Math.abs(center.x - start.x - start.width - (end.x - center.x - center.width))).toBeLessThan(1)
      } else {
        expect(Math.abs(center.x + center.width / 2 - (bounds.x + bounds.width / 2))).toBeLessThan(1)
      }
      expect(await bar.evaluate((node) => node.scrollWidth <= node.clientWidth + 1)).toBe(true)
      await page.getByRole("button", { name: "Done", exact: true }).focus()
      await expect(page.getByRole("button", { name: "Done", exact: true })).toBeFocused()
    }
  }
})
