import { expect, test } from "@playwright/test"

test("AppBar is usable through its public composition @browser-matrix", async ({ page }) => {
  await page.goto("/iframe.html?id=presentational-appbar--default&viewMode=story")
  await expect(page.getByRole("banner")).toBeVisible()
})
