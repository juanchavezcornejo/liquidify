import { expect, test } from "@playwright/test"

test("Heading public composition @visual @browser-matrix", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/iframe.html?id=composed-heading--default&viewMode=story")
  await expect(page.getByRole("heading", { level: 3, name: "Semantic heading" })).toBeVisible()
  await expect(page.locator("#storybook-root")).toHaveScreenshot("heading-default.png", {
    maxDiffPixelRatio: 0.002,
    maxDiffPixels: 50,
  })
})
