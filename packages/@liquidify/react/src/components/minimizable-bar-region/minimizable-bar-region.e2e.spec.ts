import { expect, test } from "@playwright/test"
import { expectForcedColorsFocusRing } from "../../test-utils/forced-colors"

test("MinimizableBarRegion is usable through its public composition @browser-matrix", async ({ page }) => {
  await page.goto("/iframe.html?id=controls-minimizablebarregion--default&viewMode=story")
  await page.getByRole("button", { name: "Expand actions" }).click()
  await expect(page.getByRole("button", { name: "Action", exact: true })).toBeVisible()
})

test("composed controls retain forced-colors focus", async ({ page }) => {
  await page.goto("/iframe.html?id=controls-minimizablebarregion--default&viewMode=story")
  await expectForcedColorsFocusRing(page, page.getByRole("button", { name: "Expand actions", exact: true }))
})
