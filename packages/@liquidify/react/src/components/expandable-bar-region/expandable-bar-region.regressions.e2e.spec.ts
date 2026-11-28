import { expect, test } from "@playwright/test"

const url = (controlled = false) =>
  `/iframe.html?id=controls-expandablebarregion-regressions--${controlled ? "controlled" : "uncontrolled"}&viewMode=story`

for (const controlled of [false, true]) {
  test(`retains drafts, selection and reading order across placement changes controlled=${controlled} @browser-matrix`, async ({
    page,
  }) => {
    await page.goto(url(controlled))
    const field = page.getByRole("textbox", { name: "Retained draft" })
    await field.fill("UNSAVED DRAFT")
    await field.evaluate((element: HTMLInputElement) => {
      element.setSelectionRange(2, 6)
      element.dataset.identity = "original"
    })
    for (const name of ["Place above", "Place below"]) {
      await page.getByRole("button", { name, exact: true }).evaluate((element: HTMLButtonElement) => element.click())
      await expect(field).toHaveAttribute("data-identity", "original")
      await expect(field).toHaveValue("UNSAVED DRAFT")
      await expect(field).toBeFocused()
      expect(
        await field.evaluate((element: HTMLInputElement) => [element.selectionStart, element.selectionEnd]),
      ).toEqual([2, 6])
      const trigger = page.getByRole("button", { name: "Close actions", exact: true })
      expect(
        await trigger.evaluate((element) => {
          const contentId = element.getAttribute("aria-controls")
          if (!contentId) throw new Error("Missing disclosure relationship")
          const content = document.getElementById(contentId)
          if (!content) throw new Error("Missing persistent content")
          return Boolean(content.compareDocumentPosition(element) & Node.DOCUMENT_POSITION_FOLLOWING)
        }),
      ).toBe(name === "Place above")
    }
    await field.press("Escape")
    await page.getByRole("button", { name: "Place above", exact: true }).click()
    await page.getByRole("button", { name: "Expand actions", exact: true }).click()
    await expect(field).toHaveValue("UNSAVED DRAFT")
    await expect(field).toHaveAttribute("data-identity", "original")
  })
}

test("respects default, canceled and caller-selected close focus @browser-matrix", async ({ page }) => {
  for (const policy of ["default", "cancel", "outside"]) {
    await page.goto(url())
    await page.getByLabel("Focus policy").selectOption(policy)
    await page.getByRole("textbox").focus()
    await page
      .getByRole("button", { name: "Clear trace", exact: true })
      .evaluate((element: HTMLButtonElement) => element.click())
    await page.getByRole("textbox").press("Escape")
    await expect(page.getByTestId("focus-trace")).toHaveText(
      policy === "default" ? '["callback","trigger"]' : '["callback"]',
    )
    if (policy === "default")
      await expect(page.getByRole("button", { name: "Expand actions", exact: true })).toBeFocused()
    if (policy === "outside")
      await expect(page.getByRole("button", { name: "Outside destination", exact: true })).toBeFocused()
  }
})

test("preserves consumed/composing Escape, rejected close requests and outside focus @browser-matrix", async ({
  page,
}) => {
  await page.goto(url(true))
  await page.getByLabel("Consume Escape").check()
  const field = page.getByRole("textbox")
  await field.fill("retained")
  await field.press("Escape")
  await expect(page.getByTestId("open-requests")).toHaveText("[]")
  await page.getByLabel("Consume Escape").uncheck()
  await field.evaluate((element) =>
    element.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, isComposing: true })),
  )
  await expect(page.getByTestId("open-requests")).toHaveText("[]")
  await page.getByLabel("Accept requests").uncheck()
  await field.press("Escape")
  await expect(page.getByRole("button", { name: "Close actions", exact: true })).toHaveAttribute(
    "aria-expanded",
    "true",
  )
  await expect(field).toHaveValue("retained")
  await page.getByRole("button", { name: "Outside destination", exact: true }).focus()
  await page
    .getByRole("button", { name: "Clear trace", exact: true })
    .evaluate((element: HTMLButtonElement) => element.click())
  await page
    .getByRole("button", { name: "Parent close", exact: true })
    .evaluate((element: HTMLButtonElement) => element.click())
  await expect(page.getByRole("button", { name: "Outside destination", exact: true })).toBeFocused()
  await expect(page.getByTestId("focus-trace")).toHaveText("[]")
})

for (const mode of ["normal", "os-increased", "app-increased", "forced-colors"] as const) {
  for (const theme of ["light", "dark"] as const) {
    test(`close focus cancellation ${mode} ${theme}`, async ({ page }, info) => {
      await page.emulateMedia({
        colorScheme: theme,
        contrast: mode === "os-increased" ? "more" : "no-preference",
        forcedColors: mode === "forced-colors" ? "active" : "none",
      })
      await page.goto(`${url()}&globals=labTheme:${theme};labContrast:${mode === "app-increased" ? "on" : "auto"}`)
      await page.getByLabel("Focus policy").selectOption("cancel")
      await page.getByRole("textbox").focus()
      await page
        .getByRole("button", { name: "Clear trace", exact: true })
        .evaluate((element: HTMLButtonElement) => element.click())
      await page.getByRole("textbox").press("Escape")
      await expect(page.getByTestId("focus-trace")).toHaveText('["callback"]')
      const media = await page.evaluate(() => ({
        dark: matchMedia("(prefers-color-scheme: dark)").matches,
        contrast: matchMedia("(prefers-contrast: more)").matches,
        forced: matchMedia("(forced-colors: active)").matches,
        app: !!document.querySelector('[data-glass-contrast="on"]'),
      }))
      expect(media).toEqual({
        dark: theme === "dark",
        contrast: mode === "os-increased",
        forced: mode === "forced-colors",
        app: mode === "app-increased",
      })
      await info.attach("mode-and-colors", {
        body: JSON.stringify({
          media,
          computed: await page.getByRole("group", { name: "Actions", exact: true }).evaluate((element) => {
            const s = getComputedStyle(element)
            return { color: s.color, background: s.backgroundColor, border: s.borderColor, outline: s.outline }
          }),
        }),
        contentType: "application/json",
      })
    })
  }
}
