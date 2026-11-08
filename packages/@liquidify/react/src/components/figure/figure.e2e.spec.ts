import { expect, test } from "@playwright/test"

test("Figure public composition @visual @browser-matrix", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/iframe.html?id=composed-figure--default&viewMode=story")
  await expect(page.getByRole("figure", { name: "A supplied diagram" })).toBeVisible()
  await expect(page.locator("#storybook-root")).toHaveScreenshot("figure-default.png", {
    maxDiffPixelRatio: 0.002,
    maxDiffPixels: 50,
  })
})
