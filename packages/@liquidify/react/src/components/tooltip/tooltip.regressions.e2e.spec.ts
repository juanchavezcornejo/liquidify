import { expect, type Locator, type Page, test } from "@playwright/test"

const STORY = "/iframe.html?id=internal-tooltip-regressions--default&viewMode=story"

const composingEscape = (input: Locator, fallback: boolean): Promise<boolean> =>
  input.evaluate((node, useFallback) => {
    node.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true, data: "候補" }))
    const event = new KeyboardEvent("keydown", {
      key: "Escape",
      bubbles: true,
      cancelable: true,
      isComposing: !useFallback,
      keyCode: useFallback ? 229 : 27,
    })
    node.dispatchEvent(event)
    return event.defaultPrevented
  }, fallback)

const endComposition = (input: Locator) =>
  input.evaluate((node) => {
    node.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true, data: "候補" }))
  })

const focusForHelp = async (page: Page, input: Locator, label: string): Promise<Locator> => {
  const panel = page.getByRole("tooltip", { name: label, exact: true })
  await expect(async () => {
    await input.focus()
    try {
      await expect(panel).toBeVisible({ timeout: 500 })
    } catch (error) {
      // Retry a focus that arrived before the native show listener was attached.
      await input.blur()
      throw error
    }
  }).toPass({ timeout: 10_000 })
  return panel
}

// Mutation-Probe: remove either Popup composition guard; the event is prevented and help closes.
test.describe("Tooltip composing Escape", { tag: "@browser-matrix" }, () => {
  for (const ownership of ["uncontrolled", "controlled", "rejected"] as const) {
    for (const fallback of [false, true]) {
      test(`${ownership}: ${fallback ? "keyCode=229" : "isComposing"}`, async ({ page }) => {
        await page.emulateMedia({ reducedMotion: "reduce" })
        await page.goto(STORY)
        const native = page.getByRole("textbox", { name: "Native composition control" })
        await native.fill("候補 draft")
        expect(await composingEscape(native, fallback)).toBe(false)
        await endComposition(native)

        const owner = page.getByTestId(`tooltip-ime-${ownership}`)
        const input = owner.getByRole("textbox")
        if (ownership === "rejected") await owner.getByRole("button", { name: "Show externally" }).click()
        const panel = await focusForHelp(page, input, `${ownership} draft help`)
        await input.fill("候補 draft")
        await input.evaluate((node) => {
          node.setAttribute("data-original-input", "true")
        })
        const description = await input.getAttribute("aria-describedby")
        await expect(input).toHaveAccessibleDescription(`Persistent description ${ownership} draft help`)

        expect(await composingEscape(input, fallback)).toBe(false)
        await expect(panel).toBeVisible()
        await expect(owner.getByTestId("tooltip-close-count")).toHaveText("0")
        await expect(input).toBeFocused()
        await expect(input).toHaveValue("候補 draft")
        await expect(input).toHaveAttribute("data-original-input", "true")
        await expect(input).toHaveAttribute("aria-describedby", description as string)

        await endComposition(input)
        await page.keyboard.press("Escape")
        await expect(owner.getByTestId("tooltip-close-count")).toHaveText("1")
        await expect(input).toBeFocused()
        await expect(input).toHaveValue("候補 draft")
        await expect(input).toHaveAttribute("data-original-input", "true")
        if (ownership === "rejected") {
          await expect(panel).toBeVisible()
          await expect(input).toHaveAttribute("aria-describedby", description as string)
        } else {
          await expect(panel).toHaveCount(0)
          await expect(input).toHaveAccessibleDescription("Persistent description")
        }
      })
    }
  }

  for (const fallback of [false, true]) {
    test(`nested in Dialog: ${fallback ? "keyCode=229" : "isComposing"}`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" })
      await page.goto(STORY)
      await page.getByRole("button", { name: "Open nested dialog" }).click()
      const dialog = page.getByRole("dialog", { name: "Tooltip composition dialog", exact: true })
      const input = dialog.getByRole("textbox", { name: "Nested draft" })
      const panel = await focusForHelp(page, input, "Nested draft help")
      await input.fill("候補 draft")
      await input.evaluate((node) => {
        node.setAttribute("data-original-input", "true")
      })
      expect(await composingEscape(input, fallback)).toBe(false)
      await expect(panel).toBeVisible()
      await expect(dialog).toBeVisible()
      await expect(page.getByTestId("nested-tooltip-close-count")).toHaveText("0")
      await expect(page.getByTestId("dialog-close-count")).toHaveText("0")
      await expect(input).toBeFocused()
      await expect(input).toHaveValue("候補 draft")

      await endComposition(input)
      await page.keyboard.press("Escape")
      await expect(panel).toHaveCount(0)
      await expect(page.getByTestId("nested-tooltip-close-count")).toHaveText("1")
      await expect(page.getByTestId("dialog-close-count")).toHaveText("0")
      await expect(dialog).toBeVisible()
      await expect(input).toBeFocused()
      await expect(input).toHaveValue("候補 draft")
      await expect(input).toHaveAttribute("data-original-input", "true")
      await expect(input).toHaveAccessibleDescription("Persistent nested description")
      await page.keyboard.press("Escape")
      await expect(dialog).toHaveCount(0)
      await expect(page.getByTestId("dialog-close-count")).toHaveText("1")
    })
  }
})
