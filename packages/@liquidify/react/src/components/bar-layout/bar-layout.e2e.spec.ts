import { expect, test } from "@playwright/test"
import { expectForcedColorsFocusRing } from "../../test-utils/forced-colors"

test("BarLayout is usable through its public composition @browser-matrix", async ({ page }) => {
  await page.goto("/iframe.html?id=presentational-barlayout--default&viewMode=story")
  await expect(page.getByRole("searchbox").or(page.getByRole("textbox"))).toBeVisible()
})

test("composed controls retain forced-colors focus", async ({ page }) => {
  await page.goto("/iframe.html?id=presentational-barlayout--default&viewMode=story")
  await expectForcedColorsFocusRing(page, page.getByRole("button", { name: "Back", exact: true }))
})
