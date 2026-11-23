import { expect, test } from "@playwright/test"
import { expectForcedColorsFocusRing } from "../../test-utils/forced-colors"

test("NavigationStack public composition @browser-matrix", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/iframe.html?id=controls-navigationstack--default&viewMode=story")
  await page.getByRole("button", { name: "Open chapter", exact: true }).click()
  await expect(page.getByRole("heading", { name: "Chapter" })).toBeFocused()
  await page.getByRole("button", { name: "Back", exact: true }).click()
  await expect(page.getByRole("heading", { name: "Root", exact: true })).toBeVisible()
})

test("NavigationStack retains forced-colors focus", async ({ page }) => {
  await page.goto("/iframe.html?id=controls-navigationstack--default&viewMode=story")
  await page.getByRole("button", { name: "Open chapter", exact: true }).click()
  await expectForcedColorsFocusRing(page, page.getByRole("button", { name: "Back", exact: true }))
})
test("NavigationStack focused @visual", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 600 })
  await page.emulateMedia({ reducedMotion: "reduce", colorScheme: "light" })
  await page.goto("/iframe.html?id=controls-navigationstack--default&viewMode=story")
  await page.getByRole("button", { name: "Open chapter", exact: true }).click()
  await page.keyboard.press("Tab")
  await page.getByRole("button", { name: "Back", exact: true }).focus()
  await expect(page.getByRole("button", { name: "Back", exact: true })).toBeFocused()
  await expect(page.locator(".lq-navigation-stack")).toHaveScreenshot("navigation-stack-focused.png", {
    maxDiffPixelRatio: 0.002,
    maxDiffPixels: 50,
  })
})
