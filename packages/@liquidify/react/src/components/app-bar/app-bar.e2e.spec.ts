import { expect, test } from "@playwright/test"
import { expectForcedColorsFocusRing } from "../../test-utils/forced-colors"

test("AppBar is usable through its public composition @browser-matrix", async ({ page }) => {
  await page.goto("/iframe.html?id=presentational-appbar--default&viewMode=story")
  await expect(page.getByRole("banner")).toBeVisible()
})

test("composed controls retain forced-colors focus", async ({ page }) => {
  await page.goto("/iframe.html?id=presentational-appbar--default&viewMode=story")
  await expectForcedColorsFocusRing(page, page.getByRole("button", { name: "Back", exact: true }))
})
