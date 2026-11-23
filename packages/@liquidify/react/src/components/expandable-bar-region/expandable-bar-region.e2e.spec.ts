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

for (const state of ["focused", "disabled"] as const) {
  test(`composed controls ${state} @visual`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.emulateMedia({ reducedMotion: "reduce", colorScheme: "light" })
    const variant = state === "disabled" ? "disabled-controls" : "default"
    await page.goto(`/iframe.html?id=controls-expandablebarregion--${variant}&viewMode=story`)
    const control = page.getByRole("button", { name: "Expand actions", exact: true })
    if (state === "focused") {
      await page.keyboard.press("Tab")
      await control.focus()
      await expect(control).toBeFocused()
    } else {
      await expect(control).toBeDisabled()
    }
    await expect(page).toHaveScreenshot(`expandable-bar-region-${state}.png`, {
      maxDiffPixelRatio: 0.002,
      maxDiffPixels: 50,
    })
  })
}

test("localized action names stay independent of visible label (L-010) @browser-matrix", async ({ page }) => {
  await page.goto("/iframe.html?id=controls-expandablebarregion--localized-actions&viewMode=story")
  const trigger = page.getByRole("button", { name: "Abrir Mi Área" })
  await expect(trigger).toHaveText("Mi Área")
  await trigger.focus()
  await page.keyboard.press("Enter")
  await expect(page.getByRole("button", { name: "Cerrar Mi Área" })).toHaveText("Mi Área")
  await page.keyboard.press("Escape")
  await expect(page.getByRole("button", { name: "Abrir Mi Área" })).toHaveText("Mi Área")
})
