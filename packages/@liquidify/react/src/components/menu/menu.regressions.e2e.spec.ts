import { expect, test } from "@playwright/test"

const modes = ["normal", "os-increased", "app-increased", "forced-colors"] as const
for (const mode of modes)
  for (const theme of ["light", "dark"] as const) {
    test(`Menu focus: ${mode} ${theme}`, { tag: "@browser-matrix" }, async ({ page }, testInfo) => {
      await page.emulateMedia({
        colorScheme: theme,
        contrast: mode === "os-increased" ? "more" : "no-preference",
        forcedColors: mode === "forced-colors" ? "active" : "none",
        reducedMotion: "no-preference",
      })
      await page.goto(
        `/iframe.html?id=audit-menu--focus&viewMode=story&globals=labTheme:${theme}&args=increasedContrast:${mode === "app-increased"}`,
      )
      const trigger = page.getByRole("button", { name: "Commands", exact: true }),
        run = page.getByRole("menuitem", { name: "Run command", exact: true })
      const open = async () => {
        await trigger.focus()
        await page.keyboard.press("ArrowDown")
        await expect(run).toBeFocused()
      }
      await open()
      if (mode === "app-increased") await expect(page.locator('.lq-menu-panel[data-glass-contrast="on"]')).toBeVisible()
      const media = await page.evaluate(() => ({
        dark: matchMedia("(prefers-color-scheme:dark)").matches,
        contrast: matchMedia("(prefers-contrast:more)").matches,
        forced: matchMedia("(forced-colors:active)").matches,
        reduced: matchMedia("(prefers-reduced-motion:reduce)").matches,
      }))
      expect(media).toEqual({
        dark: theme === "dark",
        contrast: mode === "os-increased",
        forced: mode === "forced-colors",
        reduced: false,
      })
      const computed = await page.locator(".lq-menu-panel,.lq-menu-panel *").evaluateAll((els) =>
        els.map((el) => {
          const s = getComputedStyle(el)
          const ancestors = []
          for (let n = el.parentElement; n; n = n.parentElement) {
            const a = getComputedStyle(n)
            ancestors.push({
              tag: n.tagName,
              color: a.color,
              background: a.backgroundColor,
              contrast: n.getAttribute("data-glass-contrast"),
            })
          }
          return {
            text: el.textContent,
            color: s.color,
            background: s.backgroundColor,
            border: s.borderColor,
            outline: s.outline,
            boxShadow: s.boxShadow,
            animation: s.animationName,
            animationDuration: s.animationDuration,
            scheme: s.colorScheme,
            ancestors,
          }
        }),
      )
      await testInfo.attach("presentation-and-focus", {
        body: JSON.stringify({ mode, theme, media, computed }),
        contentType: "application/json",
      })
      await page.keyboard.press("Enter")
      await expect(page.getByRole("menu")).toHaveCount(0)
      await expect(trigger).toBeFocused()
      await expect(page.locator("#menu-calls")).toHaveText("Calls: 1")
      await open()
      await page.keyboard.press("Tab")
      await expect(page.locator("#menu-after")).toBeFocused()
      await expect(page.getByRole("menu")).toHaveCount(0)
      await open()
      await page.keyboard.press("Shift+Tab")
      await expect(page.locator("#menu-before")).toBeFocused()
      await expect(page.getByRole("menu")).toHaveCount(0)
      await open()
      await page.getByRole("menuitem", { name: "Keep open", exact: true }).press("Enter")
      await expect(page.getByRole("menu")).toBeVisible()
      await expect(page.getByRole("menuitem", { name: "Keep open", exact: true })).toBeFocused()
      await page.keyboard.press("Escape")
      await expect(trigger).toBeFocused()
      await open()
      await page.getByRole("menuitem", { name: "Nested commands", exact: true }).press("ArrowRight")
      await page.getByRole("menuitem", { name: "Run nested command", exact: true }).press("Space")
      await expect(trigger).toBeFocused()
      await expect(page.getByRole("menu")).toHaveCount(0)
      await open()
      await page.getByRole("menuitem", { name: "Focus editor", exact: true }).press("Enter")
      await expect(page.getByRole("textbox", { name: "Outside editor" })).toBeFocused()
      await open()
      await page.getByRole("menuitem", { name: "Open dialog", exact: true }).press("Enter")
      await expect(page.getByRole("dialog")).toBeVisible()
      await expect(page.locator("#modal-before")).toBeFocused()
      const modalTrigger = page.getByRole("button", { name: "Modal commands", exact: true })
      await modalTrigger.focus()
      await page.keyboard.press("ArrowDown")
      await page.keyboard.press("Tab")
      await expect(page.locator("#modal-after")).toBeFocused()
      await expect(page.getByRole("dialog")).toBeVisible()
      await modalTrigger.focus()
      await page.keyboard.press("ArrowDown")
      await page.keyboard.press("Shift+Tab")
      await expect(page.locator("#modal-before")).toBeFocused()
      await page.keyboard.press("Escape")
      await expect(page.getByRole("dialog")).toHaveCount(0)
      await page.getByRole("button", { name: "Refuse close: false", exact: true }).click()
      await open()
      await page.keyboard.press("Enter")
      await expect(page.getByRole("menu")).toBeVisible()
      await expect(run).toBeFocused()
      await page.keyboard.press("Tab")
      await expect(page.locator("#menu-after")).toBeFocused()
      await expect(page.getByRole("menu")).toBeVisible()
      await page
        .getByRole("button", { name: "Refuse close: true", exact: true })
        .evaluate((el) => (el as HTMLButtonElement).click())
      await run.focus()
      await page.keyboard.press("Enter")
      await expect(trigger).toBeFocused()
      await expect(page.getByRole("menu")).toHaveCount(0)
      await open()
      await page.getByRole("menuitem", { name: "Remove trigger", exact: true }).press("Enter")
      await expect(trigger).toHaveCount(0)
      await expect(page.getByRole("menu")).toHaveCount(0)
    })
  }
