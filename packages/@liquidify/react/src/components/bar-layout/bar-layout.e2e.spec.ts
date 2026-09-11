import { expect, test } from "@playwright/test"

test("BarLayout is usable through its public composition @browser-matrix", async ({ page }) => {
  await page.goto("/iframe.html?id=presentational-barlayout--default&viewMode=story")
  await expect(page.getByRole("searchbox").or(page.getByRole("textbox"))).toBeVisible()
})
