import { expect, test } from "@playwright/test"

const frame = (story: string, args = "", globals = ""): string =>
  `/iframe.html?${new URLSearchParams({ id: story, viewMode: "story", args, globals })}`

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" })
})

// Mutation-Probe: restore the broad Popup querySelector; hidden/inert entry assertions fail.
for (const mode of ["normal", "os-increased", "app-increased", "forced-colors"] as const) {
  for (const theme of ["light", "dark"] as const) {
    test(`eligible focus entry: ${mode} ${theme}`, { tag: "@browser-matrix" }, async ({ page }, testInfo) => {
      await page.emulateMedia({
        colorScheme: theme,
        contrast: mode === "os-increased" ? "more" : "no-preference",
        forcedColors: mode === "forced-colors" ? "active" : "none",
      })
      const samples = []
      for (const variant of [
        "hidden",
        "ancestor",
        "display",
        "visibility",
        "inert",
        "disabled",
        "hidden-input",
        "negative",
        "order",
        "empty",
        "caller",
      ]) {
        await page.goto(
          frame(
            "presentational-popover-regressions--focus-entry",
            `variant:${variant}`,
            `labTheme:${theme};labContrast:${mode === "app-increased" ? "on" : "auto"}`,
          ),
        )
        const trigger = page.getByRole("button", { name: "Open details", exact: true })
        await trigger.click()
        const panel = page.getByRole("dialog", { name: "Document details", exact: true })
        await expect(panel).toBeVisible()
        if (variant === "empty") await expect(panel).toBeFocused()
        else if (variant === "caller")
          await expect(page.getByRole("textbox", { name: "Chosen draft", exact: true })).toBeFocused()
        else if (variant === "order")
          await expect(page.getByRole("button", { name: "First control", exact: true })).toBeFocused()
        else await expect(page.getByRole("textbox", { name: "Visible draft", exact: true })).toBeFocused()
        const capture = await panel.evaluate((node) => {
          const styles = [node, document.activeElement as HTMLElement].map((element) => {
            const css = getComputedStyle(element)
            return {
              tag: element.tagName,
              color: css.color,
              background: css.backgroundColor,
              border: css.borderColor,
              outline: css.outline,
              colorScheme: css.colorScheme,
            }
          })
          return {
            inside: node.contains(document.activeElement),
            appContrast: node.getAttribute("data-glass-contrast"),
            dark: matchMedia("(prefers-color-scheme: dark)").matches,
            increased: matchMedia("(prefers-contrast: more)").matches,
            forced: matchMedia("(forced-colors: active)").matches,
            styles,
          }
        })
        expect(capture.inside).toBe(true)
        expect(capture.dark).toBe(theme === "dark")
        expect(capture.increased).toBe(mode === "os-increased")
        expect(capture.forced).toBe(mode === "forced-colors")
        if (mode === "app-increased") expect(capture.appContrast).toBe("on")
        samples.push({ variant, ...capture })
        await page.keyboard.press("Escape")
        await expect(panel).toHaveCount(0)
        await expect(trigger).toBeFocused()
      }
      await testInfo.attach("focus-mode-evidence", {
        body: JSON.stringify({ mode, theme, samples }, null, 2),
        contentType: "application/json",
      })
    })
  }
}

// Mutation-Probe: remove either shared composing-Escape guard; draft/identity/callback checks fail.
for (const controlled of [false, true]) {
  for (const controlledDraft of [false, true]) {
    test(`composing Escape: controlled open=${controlled} draft=${controlledDraft}`, {
      tag: "@browser-matrix",
    }, async ({ page }) => {
      for (const fallback of [false, true]) {
        await page.goto(
          frame(
            "presentational-popover-regressions--ime-editor",
            `controlled:${controlled};controlledDraft:${controlledDraft}`,
          ),
        )
        const trigger = page.getByRole("button", { name: "Open details", exact: true })
        await trigger.click()
        const input = page.getByRole("textbox", { name: "Draft", exact: true })
        await input.fill("編集中の候補")
        const original = await input.elementHandle()
        const event = await input.evaluate((node, fallback) => {
          node.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true, data: "候補" }))
          const event = new KeyboardEvent("keydown", {
            key: "Escape",
            bubbles: true,
            cancelable: true,
            isComposing: !fallback,
            keyCode: fallback ? 229 : 27,
          })
          node.dispatchEvent(event)
          return { prevented: event.defaultPrevented, isComposing: event.isComposing, keyCode: event.keyCode }
        }, fallback)
        expect(event.prevented).toBe(false)
        expect(event.isComposing).toBe(!fallback)
        expect(event.keyCode).toBe(fallback ? 229 : 27)
        await expect(input).toHaveValue("編集中の候補")
        await expect(input).toBeFocused()
        expect(await original?.evaluate((node) => node === document.querySelector("#regression-draft"))).toBe(true)
        await expect(page.getByRole("status", { name: "Open requests" })).toHaveText("[true]")
        await input.dispatchEvent("compositionend")
        await page.keyboard.press("Escape")
        await expect(page.getByRole("dialog")).toHaveCount(0)
        await expect(page.getByRole("status", { name: "Open requests" })).toHaveText("[true,false]")
        await expect(trigger).toBeFocused()
      }
    })
  }
}

// Mutation-Probe: reset the draft in onOpenChange(false), or discard it when saving.
test("editable example retains drafts until Save or explicit Cancel", { tag: "@browser-matrix" }, async ({ page }) => {
  await page.goto(frame("presentational-popover--editable-draft"))
  const trigger = page.getByRole("button", { name: "Edit title", exact: true })
  const draft = page.getByRole("textbox", { name: "Document title", exact: true })
  const panel = page.getByRole("dialog", { name: "Edit document title", exact: true })
  await trigger.click()
  await draft.fill("Retained draft")
  await page.getByRole("button", { name: "Continue outside editor", exact: true }).click()
  await expect(panel).toHaveCount(0)
  await trigger.click()
  await expect(draft).toHaveValue("Retained draft")
  await draft.fill("Focus-loss draft")
  await page.getByRole("button", { name: "Continue outside editor", exact: true }).focus()
  await expect(panel).toHaveCount(0)
  await trigger.click()
  await expect(draft).toHaveValue("Focus-loss draft")
  await page.keyboard.press("Escape")
  await expect(panel).toHaveCount(0)
  await trigger.click()
  await expect(draft).toHaveValue("Focus-loss draft")
  await page.getByRole("button", { name: "Save title", exact: true }).click()
  await expect(panel).toHaveCount(0)
  await expect(page.getByText("Saved title: Focus-loss draft", { exact: true })).toBeVisible()
  await trigger.click()
  await draft.fill("Discard this change")
  await page.getByRole("button", { name: "Cancel editing", exact: true }).click()
  await expect(panel).toHaveCount(0)
  await trigger.click()
  await expect(draft).toHaveValue("Focus-loss draft")
})
