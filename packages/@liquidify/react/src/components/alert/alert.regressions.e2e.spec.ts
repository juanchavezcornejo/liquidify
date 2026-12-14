import { expect, test } from "@playwright/test"

const STORY = "/iframe.html?id=internal-alert-regressions--default&viewMode=story"
const TITLE = "Confirm the permanent deletion of your selected documents?"

// Mutation-Probe: remove the composing-Escape guard; this closes Alert and replaces the uncontrolled input.
test.describe("Alert composition", { tag: "@browser-matrix" }, () => {
  for (const name of [
    "Controlled draft",
    "Uncontrolled draft",
    "Controlled native draft",
    "Uncontrolled native draft",
  ]) {
    for (const fallback of [false, true]) {
      test(`${name}: composing Escape ${fallback ? "229" : "isComposing"}`, async ({ page }) => {
        await page.emulateMedia({ reducedMotion: "reduce" })
        await page.goto(STORY)
        await page.getByRole("button", { name: "Open regression alert" }).click()
        const input = page.getByRole("textbox", { name, exact: true })
        await input.fill("候補 draft")
        await input.evaluate((node) => node.setAttribute("data-original-input", "true"))
        await input.dispatchEvent("compositionstart", { data: "候補" })
        const prevented = await input.evaluate((node, useFallback) => {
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
        expect(prevented).toBe(false)
        await expect(page.getByRole("dialog", { name: TITLE })).toBeVisible()
        await expect(page.getByTestId("alert-close-count")).toHaveText("0")
        await page.getByRole("button", { name: "Rerender 0" }).click()
        await expect(input).toHaveAttribute("data-original-input", "true")
        await expect(input).toHaveValue("候補 draft")
        await input.dispatchEvent("compositionend", { data: "候補" })
        await page.getByRole("button", { name: "Keep all documents" }).focus()
        await page.keyboard.press("Escape")
        await expect(page.getByRole("dialog")).toHaveCount(0)
        await expect(page.getByTestId("alert-close-count")).toHaveText("1")
      })
    }
  }
})

// Mutation-Probe: stop propagating owner direction or replace start with left; RTL position/alignment fails.
test.describe("Alert inherited RTL", { tag: "@browser-matrix" }, () => {
  for (const documentDir of ["ltr", "rtl"] as const) {
    test(`document ${documentDir}, inverse local direction and live overrides`, async ({ page }) => {
      const local = documentDir === "ltr" ? "rtl" : "ltr"
      await page.emulateMedia({ reducedMotion: "reduce" })
      await page.goto(STORY)
      await page.getByTestId("alert-owner").evaluate(
        (node, { doc, owner }) => {
          document.documentElement.dir = doc
          node.setAttribute("dir", owner)
        },
        { doc: documentDir, owner: local },
      )
      await page.getByRole("button", { name: "Open regression alert" }).click()
      const dialog = page.getByRole("dialog", { name: TITLE })
      const input = page.getByRole("textbox", { name: "Controlled draft", exact: true })
      await input.fill("مسودة draft")
      await input.evaluate((node) => node.setAttribute("data-original-input", "true"))
      const check = async (direction: string) => {
        await expect(dialog).toHaveCSS("direction", direction)
        await expect(dialog.locator(".lq-alert-header")).toHaveCSS("text-align", "start")
        await expect(dialog.locator(".lq-alert-message")).toHaveCSS("text-align", "start")
        const positions = await dialog.evaluate((root) =>
          Array.from(root.querySelectorAll(".lq-alert-action"), (node) => node.getBoundingClientRect().x),
        )
        const [first, second] = positions
        if (first === undefined || second === undefined) throw new Error("Expected two positioned actions")
        expect(direction === "rtl" ? first > second : first < second).toBe(true)
        await expect(dialog.locator(".lq-alert-action")).toHaveText(["Keep all documents", "Delete permanently"])
        await expect(input).toHaveAttribute("data-original-input", "true")
        await expect(input).toHaveValue("مسودة draft")
      }
      await check(local)
      await page.getByTestId("alert-owner-override").evaluate((node, dir) => node.setAttribute("dir", dir), documentDir)
      await check(documentDir)
      await page.getByTestId("alert-owner").evaluate((node, dir) => node.setAttribute("dir", dir), documentDir)
      await check(documentDir)
      await page.getByTestId("alert-owner-override").evaluate((node) => node.removeAttribute("dir"))
      await check(documentDir)
      await page.getByTestId("alert-owner").evaluate((node, dir) => node.setAttribute("dir", dir), local)
      await check(local)
      await page.getByRole("button", { name: "Keep all documents" }).click()
      await expect(dialog).toHaveCount(0)
      await page.getByRole("button", { name: "Open regression alert" }).click()
      await expect(dialog).toHaveCSS("direction", local)
      await expect(input).toHaveValue("مسودة draft")
    })
  }

  test("responds to ancestor class/style, nested overlays and cleans up", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.goto(STORY)
    await page.getByTestId("alert-owner").evaluate((node) => {
      node.removeAttribute("dir")
      node.classList.add("alert-fixture-rtl")
    })
    await page.getByRole("button", { name: "Open regression alert" }).focus()
    await page.keyboard.press("Enter")
    const outer = page.locator(".lq-alert").first()
    await expect(outer).toHaveCSS("direction", "rtl")
    await page
      .getByTestId("alert-owner")
      .evaluate((node) => node.classList.replace("alert-fixture-rtl", "alert-fixture-ltr"))
    await expect(outer).toHaveCSS("direction", "ltr")
    await page.getByTestId("alert-owner").evaluate((node) => ((node as HTMLElement).style.direction = "rtl"))
    await expect(outer).toHaveCSS("direction", "rtl")
    await page.getByRole("button", { name: "Open nested alert" }).focus()
    await page.keyboard.press("Enter")
    await expect(page.getByRole("dialog", { name: "Nested confirmation" })).toHaveCSS("direction", "rtl")
    await page.getByTestId("alert-owner").evaluate((node) => ((node as HTMLElement).style.direction = "ltr"))
    await expect(outer).toHaveCSS("direction", "ltr")
    await expect(page.getByRole("dialog", { name: "Nested confirmation" })).toHaveCSS("direction", "ltr")
    await page.keyboard.press("Escape")
    await expect(page.getByRole("dialog", { name: "Nested confirmation" })).toHaveCount(0)
    await expect(page.getByRole("button", { name: "Open nested alert" })).toBeFocused()
    await page.keyboard.press("Escape")
    await expect(page.locator(".lq-overlay")).toHaveCount(0)
    await expect(page.locator("[data-lq-overlay-owner]")).toHaveCount(0)
    await expect(page.getByRole("button", { name: "Open regression alert" })).toBeFocused()
    await expect(page.locator("[inert]")).toHaveCount(0)
  })
})

// Mutation-Probe: remove Alert's outer-width clamp; the 360px card and text extend beyond a 320px viewport.
test.describe("Alert expanded-copy reflow", { tag: "@browser-matrix" }, () => {
  for (const theme of ["light", "dark"] as const) {
    for (const mode of ["normal", "os-increased", "app-increased", "forced-colors"] as const) {
      for (const width of [320, 768, 1280]) {
        test(`${theme} ${mode} ${width}px`, async ({ page }, testInfo) => {
          await page.setViewportSize({ width, height: 1000 })
          await page.emulateMedia({
            colorScheme: theme,
            reducedMotion: "reduce",
            contrast: mode === "os-increased" ? "more" : "no-preference",
            forcedColors: mode === "forced-colors" ? "active" : "none",
          })
          await page.goto(`${STORY}&globals=labTheme:${theme};labContrast:${mode === "app-increased" ? "on" : "auto"}`)
          await page.getByRole("button", { name: "Open regression alert" }).click()
          const dialog = page.getByRole("dialog", { name: TITLE })
          await expect(dialog).toBeVisible()
          if (mode === "app-increased") await expect(dialog).toHaveAttribute("data-glass-contrast", "on")
          const geometry = await dialog.evaluate((node) => {
            const card = node.getBoundingClientRect()
            const elements = [...node.querySelectorAll(".lq-alert-header, .lq-alert-message, .lq-alert-action")]
            const text = elements.flatMap((element) => {
              const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT)
              const rects: { left: number; right: number }[] = []
              for (let child = walker.nextNode(); child; child = walker.nextNode()) {
                const range = document.createRange()
                range.selectNodeContents(child)
                rects.push(...[...range.getClientRects()].map((rect) => ({ left: rect.left, right: rect.right })))
              }
              return rects
            })
            return { left: card.left, right: card.right, width: card.width, viewport: innerWidth, text }
          })
          expect(geometry.left).toBeGreaterThanOrEqual(19.5)
          expect(geometry.right).toBeLessThanOrEqual(width - 19.5)
          expect(geometry.width).toBe(width === 320 ? 280 : 360)
          for (const rect of geometry.text) {
            expect(rect.left).toBeGreaterThanOrEqual(geometry.left)
            expect(rect.right).toBeLessThanOrEqual(geometry.right + 0.5)
          }
          await testInfo.attach("reflow.json", { body: JSON.stringify(geometry), contentType: "application/json" })
        })
      }
    }
  }
})
