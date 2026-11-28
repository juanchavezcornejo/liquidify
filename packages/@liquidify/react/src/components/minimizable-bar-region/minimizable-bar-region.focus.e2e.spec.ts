import { expect, test } from "@playwright/test"

for (const theme of ["light", "dark"] as const) {
  for (const mode of ["normal", "os-increased", "app-increased", "forced-colors"] as const) {
    for (const reducedMotion of ["reduce", "no-preference"] as const) {
      test(`focus ownership ${theme}, ${mode}, ${reducedMotion} @browser-matrix`, async ({ page }, info) => {
        await page.emulateMedia({
          colorScheme: theme,
          contrast: mode === "os-increased" ? "more" : "no-preference",
          forcedColors: mode === "forced-colors" ? "active" : "none",
          reducedMotion,
        })
        const globals = `labTheme:${theme};labContrast:${mode === "app-increased" ? "on" : "auto"}`
        const captures: unknown[] = []
        for (const layout of [false, true]) {
          for (const custom of [false, true]) {
            await page.goto(
              `/iframe.html?id=controls-minimizablebarregion-focus-regressions--controlled-intent&viewMode=story&globals=${globals}&args=layout:${layout};custom:${custom}`,
            )
            const trigger = page.getByRole("button", { name: "Restore controls", exact: true })
            const outside = page.getByLabel("Outside focus draft")
            const selected = page.getByRole("button", { name: "Selected focus action" })
            const handoffs = page.getByTestId("focus-handoffs")
            await trigger.focus()
            await page.keyboard.press("Enter")
            await expect(page.getByTestId("focus-requests")).toHaveText("1")
            await outside.fill("Outside retained")
            await page.keyboard.press("F9")
            await expect(outside).toBeFocused()
            await expect(handoffs).toHaveText("0")
            await expect(page.getByLabel("Retained focus draft")).toHaveValue("inner seed")
            await page.getByLabel("Retained focus draft").fill("Inner retained")
            await page.keyboard.press("F8")
            await expect(trigger).toBeFocused()
            await page.keyboard.press("Enter")
            await page.keyboard.press("F9")
            await expect(selected).toBeFocused()
            await expect(handoffs).toHaveText("1")
            await expect(outside).toHaveValue("Outside retained")
            await expect(page.getByLabel("Retained focus draft")).toHaveValue("Inner retained")

            await page.getByLabel("Expansion policy").selectOption("cancel")
            await page.getByLabel("Expansion policy").focus()
            await page.keyboard.press("F8")
            await trigger.focus()
            await page.keyboard.press("Enter")
            await expect(handoffs).toHaveText("2")
            await expect(selected).not.toBeFocused()
            await page.getByLabel("Expansion policy").selectOption("redirect")
            await page.getByLabel("Expansion policy").focus()
            await page.keyboard.press("F8")
            await trigger.focus()
            await page.keyboard.press("Enter")
            await expect(outside).toBeFocused()
            await expect(handoffs).toHaveText("3")
            if (custom) {
              await page.getByLabel("Expansion policy").selectOption("decline")
              await page.getByLabel("Expansion policy").focus()
              await page.keyboard.press("F8")
              await trigger.focus()
              await page.keyboard.press("Enter")
              await page.keyboard.press("F10")
              await trigger.focus()
              await page.keyboard.press("F9")
              await expect(selected).not.toBeFocused()
              await expect(handoffs).toHaveText("3")
            }
            const activation = await page.evaluate(() => ({
              os: matchMedia("(prefers-contrast:more)").matches,
              forced: matchMedia("(forced-colors:active)").matches,
              app: !!document.querySelector('[data-glass-contrast="on"]'),
            }))
            expect(activation).toEqual({
              os: mode === "os-increased",
              forced: mode === "forced-colors",
              app: mode === "app-increased",
            })
            captures.push(
              await page.evaluate(
                ({ layout, custom }) => {
                  const button = document.querySelector<HTMLElement>(".lq-adaptive-morph button")
                  if (!button) throw new Error("Missing retained focus action")
                  const style = getComputedStyle(button)
                  return {
                    layout,
                    custom,
                    active: document.activeElement?.getAttribute("aria-label"),
                    contrast: matchMedia("(prefers-contrast:more)").matches,
                    forced: matchMedia("(forced-colors:active)").matches,
                    app: !!document.querySelector('[data-glass-contrast="on"]'),
                    color: style.color,
                    background: style.backgroundColor,
                    border: style.borderColor,
                    outline: style.outline,
                  }
                },
                { layout, custom },
              ),
            )
          }
        }
        await page.goto(
          `/iframe.html?id=controls-minimizablebarregion-focus-regressions--native-summary&viewMode=story&globals=${globals}`,
        )
        await page.getByRole("button", { name: "Restore summary controls" }).focus()
        await page.keyboard.press("Enter")
        await expect(page.locator("summary")).toBeFocused()
        await expect(page.locator("summary")).not.toHaveAttribute("tabindex")
        await expect(page.getByText("Concealed selected action")).not.toBeVisible()
        await info.attach("computed-focus-matrix", {
          body: JSON.stringify(captures, null, 2),
          contentType: "application/json",
        })
      })
    }
  }
}
