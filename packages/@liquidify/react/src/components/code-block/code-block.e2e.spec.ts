import { expect, test } from "@playwright/test"
import { expectForcedColorsFocusRing } from "../../test-utils/forced-colors"

test("CodeBlock public composition @browser-matrix", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/iframe.html?id=composed-codeblock--default&viewMode=story")
  await expect(page.locator("#storybook-root pre")).toHaveText("const answer = 42;\n")
  await expect(page.locator("#storybook-root pre")).toHaveCSS("white-space", "pre")
})

test("CodeBlock keyboard focus survives forced colors @browser-matrix", async ({ page }) => {
  await page.goto("/iframe.html?id=composed-codeblock--default&viewMode=story")
  await expectForcedColorsFocusRing(
    page,
    page.locator("#storybook-root").getByRole("button", { name: "Copy", exact: true }),
  )
  await expectForcedColorsFocusRing(page, page.locator("#storybook-root pre"))
})

test("CodeBlock focused source @visual", async ({ page }) => {
  await page.setViewportSize({ width: 640, height: 480 })
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/iframe.html?id=composed-codeblock--default&viewMode=story")
  await page.keyboard.press("Tab")
  await page.locator("#storybook-root pre").focus()
  await expect(page.locator("#storybook-root pre")).toBeFocused()
  await expect(page.locator("#storybook-root")).toHaveScreenshot("code-block-focused.png", {
    maxDiffPixelRatio: 0.002,
    maxDiffPixels: 50,
  })
})
