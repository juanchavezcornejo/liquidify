import { expect, test } from "@playwright/test"
import { expectForcedColorsFocusRing } from "../../test-utils/forced-colors"

test("ExpandableBarRegion is usable through its public composition @browser-matrix", async ({ page }) => {
  await page.goto("/iframe.html?id=controls-expandablebarregion--default&viewMode=story")
  await page.getByRole("button", { name: "Expand actions" }).click()
  await page.getByRole("button", { name: "Action", exact: true }).click()
  await expect(page.getByRole("button", { name: "Close actions" })).toHaveAttribute("aria-expanded", "true")
})

test("composed controls retain forced-colors focus", async ({ page }) => {
  await page.goto("/iframe.html?id=controls-expandablebarregion--default&viewMode=story")
  await expectForcedColorsFocusRing(page, page.getByRole("button", { name: "Expand actions", exact: true }))
})
