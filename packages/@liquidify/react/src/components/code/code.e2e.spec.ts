import { expect, test } from "@playwright/test"

test("Code public composition @visual @browser-matrix", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/iframe.html?id=composed-code--default&viewMode=story")
  await expect(page.locator("#storybook-root code")).toHaveText("const answer = 42")
  await expect(page.locator("#storybook-root")).toHaveScreenshot("code-default.png", {
    maxDiffPixelRatio: 0.002,
    maxDiffPixels: 50,
  })
})
