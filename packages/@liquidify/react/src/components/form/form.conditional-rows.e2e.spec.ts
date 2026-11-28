import { expect, test } from "@playwright/test"

// Mutation-Probe: count raw Children.map indexes; empty slots create separator-only rows.
test.describe("conditional row separators", { tag: "@browser-matrix" }, () => {
  for (const variant of ["section", "body", "native"] as const) {
    for (const theme of ["light", "dark"] as const) {
      test(`${variant}, ${theme}: toggling the first row preserves retained drafts and focus`, async ({ page }) => {
        await page.emulateMedia({ colorScheme: theme, reducedMotion: "reduce" })
        await page.goto(
          `/iframe.html?id=internal-form-regressions--conditional-${variant}&viewMode=story&globals=labTheme:${theme}`,
        )
        const fixture = page.getByTestId("conditional-rows")
        await expect(fixture).toBeVisible()
        const draft = page.getByRole("textbox", { name: "Draft b", exact: true })
        const uncontrolled = page.getByRole("textbox", { name: "Uncontrolled b", exact: true })
        await draft.fill("retained controlled draft")
        await uncontrolled.fill("retained native draft")
        for (const input of [draft, uncontrolled])
          await input.evaluate((node) => node.setAttribute("data-retained-node", "true"))
        await draft.focus()
        await draft.evaluate((node: HTMLInputElement) => node.setSelectionRange(2, 7))
        for (const showFirst of [false, true, false, true]) {
          if (showFirst !== (await fixture.locator('[data-row-id="a"]').count()) > 0) {
            await page
              .getByRole("button", { name: "Toggle first row" })
              .evaluate((node: HTMLButtonElement) => node.click())
          }
          const expectedRows = showFirst ? ["a", "b", "c"] : ["b", "c"]
          await expect(fixture.locator("[data-row-id]")).toHaveCount(expectedRows.length)
          await expect(fixture.locator(".lq-divider")).toHaveCount(variant === "native" ? 0 : expectedRows.length - 1)
          const root = variant === "native" ? page.getByTestId("native-rows") : fixture.locator(".lq-card")
          await expect(root.locator(":scope > :first-child")).toHaveAttribute("data-row-id", showFirst ? "a" : "b")
          await expect(root.locator(":scope > :last-child")).toHaveAttribute("data-row-id", "c")
          await expect(draft).toHaveAttribute("data-retained-node", "true")
          await expect(uncontrolled).toHaveAttribute("data-retained-node", "true")
          await expect(draft).toHaveValue("retained controlled draft")
          await expect(uncontrolled).toHaveValue("retained native draft")
          await expect(draft).toBeFocused()
          expect(await draft.evaluate((node: HTMLInputElement) => [node.selectionStart, node.selectionEnd])).toEqual([
            2, 7,
          ])
        }
        if (variant === "section")
          await test
            .info()
            .attach(`section-conditional-${theme}`, { body: await fixture.screenshot(), contentType: "image/png" })
      })
    }
  }
})
