import { expect, test } from "@playwright/test"

// Mutation-Probe: unwrap Card's first row; keyed reordering replaces inputs and loses drafts/focus.
test.describe("Form keyed row identity", { tag: "@browser-matrix" }, () => {
  for (const story of ["body", "section", "strict-body", "strict-section", "native"] as const) {
    for (const theme of ["light", "dark"] as const) {
      for (const operation of ["Reorder", "Prepend", "Remove first", "Rerender"] as const) {
        test(`${story}, ${theme}, ${operation}`, async ({ page }) => {
          await page.emulateMedia({ colorScheme: theme, reducedMotion: "reduce" })
          await page.goto(
            `/iframe.html?id=internal-form-regressions--${story}&viewMode=story&globals=labTheme:${theme}`,
          )
          const fixture = page.getByTestId("form-regressions")
          await expect(fixture).toBeVisible()
          for (const id of ["a", "b", "c"]) {
            const draft = page.getByRole("textbox", { name: `Draft ${id}`, exact: true })
            const uncontrolled = page.getByRole("textbox", { name: `Uncontrolled ${id}`, exact: true })
            await draft.fill(`typed ${id} draft`)
            await uncontrolled.fill(`native ${id} draft`)
            await draft.evaluate((node) => {
              node.setAttribute("data-original-input", "true")
            })
            await uncontrolled.evaluate((node) => {
              node.setAttribute("data-original-input", "true")
            })
          }
          const focusedId = operation === "Remove first" ? "b" : "a"
          const focused = page.getByRole("textbox", { name: `Draft ${focusedId}`, exact: true })
          await focused.focus()
          await focused.evaluate((node: HTMLInputElement) => {
            node.setSelectionRange(2, 7)
          })
          // A DOM click dispatches the intended update without transferring focus to the test trigger.
          await page.getByRole("button", { name: operation, exact: true }).evaluate((node: HTMLButtonElement) => {
            node.click()
          })
          const expected =
            operation === "Reorder"
              ? ["b", "a", "c"]
              : operation === "Prepend"
                ? ["x", "a", "b", "c"]
                : operation === "Remove first"
                  ? ["b", "c"]
                  : ["a", "b", "c"]
          await expect
            .poll(() =>
              fixture
                .locator("[data-row-id]")
                .evaluateAll((nodes) => nodes.map((node) => node.getAttribute("data-row-id"))),
            )
            .toEqual(expected)
          for (const id of expected.filter((id) => id !== "x")) {
            const draft = page.getByRole("textbox", { name: `Draft ${id}`, exact: true })
            const uncontrolled = page.getByRole("textbox", { name: `Uncontrolled ${id}`, exact: true })
            await expect(draft).toHaveAttribute("data-original-input", "true")
            await expect(draft).toHaveValue(`typed ${id} draft`)
            await expect(uncontrolled).toHaveAttribute("data-original-input", "true")
            await expect(uncontrolled).toHaveValue(`native ${id} draft`)
          }
          await expect(focused).toBeFocused()
          expect(await focused.evaluate((node: HTMLInputElement) => [node.selectionStart, node.selectionEnd])).toEqual([
            2, 7,
          ])
          await expect(fixture.locator(".lq-divider")).toHaveCount(story === "native" ? 0 : expected.length - 1)
          if (story.includes("section")) {
            await expect(page.getByTestId("section-ref")).toHaveText("lq-section:null")
            await expect(fixture.locator(".lq-section-card")).toHaveAttribute("role", "group")
          }
        })
      }
    }
  }
})
