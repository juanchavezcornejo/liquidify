// Mutation-Probe: restoring defaultValue={colour} breaks the reset-to-green assertion.
import { expect, test } from "@playwright/test"

const STORY = "/iframe.html?id=controls-colorpicker--native-form&viewMode=story"
test("native form resets silently, submits the selected color and exposes the input ref", {
  tag: "@browser-matrix",
}, async ({ page }) => {
  await page.goto(STORY)
  const input = page.getByLabel("Form color", { exact: true })
  await input.evaluate((element: HTMLInputElement) => {
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set
    setter?.call(element, "#0000ff")
    element.dispatchEvent(new Event("input", { bubbles: true }))
    element.dispatchEvent(new Event("change", { bubbles: true }))
  })
  await expect(input).toHaveValue("#0000ff")
  await expect(page.locator(".lq-color-picker-well")).toHaveAttribute("data-value", "#0000ff")
  await page.getByRole("button", { name: "Read form", exact: true }).click()
  await expect(page.getByText("#0000ff", { exact: true })).toBeVisible()
  await page.getByRole("button", { name: "Reset color", exact: true }).click()
  await expect(input).toHaveValue("#00ff00")
  await expect(page.locator(".lq-color-picker-well")).toHaveAttribute("data-value", "#00ff00")
  await page.getByRole("button", { name: "Focus color", exact: true }).click()
  await expect(input).toBeFocused()
})
