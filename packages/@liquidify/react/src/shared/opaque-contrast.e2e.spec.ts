import { type BrowserContext, expect, test } from "@playwright/test"

// Mutation-Probe: drop data-lq-contrast from SolidPrimitive/Text or remove the
// ambient reset map. App/OS equality and nested-off assertions then fail.
for (const theme of ["light", "dark"] as const) {
  for (const width of [320, 1280]) {
    test(
      `opaque contrast preserves semantic pairs (${theme}, ${width})`,
      { tag: ["@safari", "@firefox"] },
      async ({ page: livePage, browser }, testInfo) => {
        let page = livePage
        const contexts: BrowserContext[] = []
        const url = `/iframe.html?id=internal-opaque-contrast--scopes&viewMode=story&globals=labTheme:${theme};labContrast:auto`
        await page.setViewportSize({ width, height: 1000 })
        await page.emulateMedia({
          colorScheme: theme,
          contrast: "no-preference",
          forcedColors: "none",
          reducedMotion: "reduce",
        })
        await page.goto(url)
        let account = page.getByRole("group", { name: "Account", exact: true })
        await expect(account).toBeVisible()
        await page.evaluate(() => document.fonts.ready)
        const label = (name: string) =>
          page.getByRole("group", { name, exact: true }).locator(":scope > .lq-group-box-label .lq-text")
        const color = async (name: string) => label(name).evaluate((el) => getComputedStyle(el).color)
        const reference = async (hc: boolean, role = "secondary") =>
          page.evaluate(
            ({ hc, role, theme }) => {
              const el = document.createElement("span")
              el.style.colorScheme = theme
              el.style.color = `light-dark(var(--lq-color-label-${role}${hc ? "-ic" : ""}-light), var(--lq-color-label-${role}${hc ? "-ic" : ""}-dark))`
              document.body.append(el)
              const value = getComputedStyle(el).color
              el.remove()
              return value
            },
            { hc, role, theme },
          )
        const geometry = () =>
          account.evaluate((el) => {
            const s = getComputedStyle(el)
            const text = el.querySelector(".lq-group-box-label .lq-text")
            if (!text) throw new Error("Missing GroupBox label")
            const t = getComputedStyle(text)
            return {
              padding: s.padding,
              radius: s.borderRadius,
              shadow: s.boxShadow,
              filter: s.filter,
              backdrop: s.backdropFilter,
              font: t.fontSize,
              weight: t.fontWeight,
            }
          })
        const normal = await reference(false)
        const hc = await reference(true)
        const before = await geometry()
        let input = page.getByRole("textbox", { name: "Draft" })
        await input.fill("caller draft")
        await expect.poll(() => color("Account")).toBe(normal)
        await expect.poll(() => color("Normal sibling")).toBe(normal)
        const receipts: Record<string, unknown> = { theme, width, normal, hc, before }
        for (const mode of ["app", "off", "os", "forced"] as const) {
          if (mode === "os" || mode === "forced") {
            // Start OS presentations with their media state already active. Playwright Firefox
            // build 1538 updates matchMedia but leaves existing CSS rules stale when
            // contrast is emulated live (also reproduced without Liquidify).
            // App on/off above still exercises a live scope and retained input.
            const context = await browser.newContext({
              viewport: { width, height: 1000 },
              colorScheme: theme,
              contrast: mode === "os" ? "more" : "no-preference",
              forcedColors: mode === "forced" ? "active" : "none",
              reducedMotion: "reduce",
            })
            contexts.push(context)
            page = await context.newPage()
            await page.goto(url)
            account = page.getByRole("group", { name: "Account", exact: true })
            await expect(account).toBeVisible()
            await page.evaluate(() => document.fonts.ready)
            input = page.getByRole("textbox", { name: "Draft" })
            await input.fill("caller draft")
          }
          await page.emulateMedia({
            contrast: mode === "os" ? "more" : "no-preference",
            forcedColors: mode === "forced" ? "active" : "none",
          })
          await page
            .getByRole("button", {
              name: mode === "app" ? "Force HC" : mode === "off" ? "Use normal colors" : "Follow OS",
              exact: true,
            })
            .click()
          if (mode !== "forced") {
            const expected = mode === "app" || mode === "os" ? hc : normal
            await expect.poll(() => color("Account")).toBe(expected)
            await expect.poll(() => color("Composite secondary")).toBe(expected)
            await expect.poll(() => color("Local normal")).toBe(mode === "os" ? hc : normal)
            await expect.poll(() => color("Local auto")).toBe(mode === "os" ? hc : normal)
            await expect.poll(() => color("Local HC")).toBe(hc)
            await expect.poll(() => color("Normal sibling")).toBe(mode === "os" ? hc : normal)
            const primary = await reference(mode === "app" || mode === "os", "primary")
            await expect.poll(() => color("Primary override")).toBe(primary)
            for (const selector of [
              ".lq-section-header .lq-text",
              ".lq-section-card .lq-text",
              ".lq-form-header .lq-text",
              ".lq-form-body .lq-text",
            ]) {
              await expect
                .poll(() =>
                  page
                    .locator(selector)
                    .first()
                    .evaluate((el) => getComputedStyle(el).color),
                )
                .toBe(expected)
            }
            expect(await geometry()).toEqual(before)
          }
          await expect(input).toHaveValue("caller draft")
          await expect(account).not.toHaveClass(/lq-glass/)
          await expect(account).not.toHaveAttribute("data-glass-material")
          receipts[mode] = await account.evaluate((el) => {
            const s = getComputedStyle(el)
            const text = el.querySelector(".lq-group-box-label .lq-text")
            if (!text) throw new Error("Missing GroupBox label")
            const t = getComputedStyle(text)
            const semanticColors = Object.fromEntries(
              Array.from(s)
                .filter((name) => name.startsWith("--lq-color-") && !name.includes("-ic"))
                .map((name) => [name, s.getPropertyValue(name).trim()]),
            )
            return {
              semanticColors,
              color: t.color,
              background: s.backgroundColor,
              outline: t.outline,
              border: s.borderColor,
              scope: el.getAttribute("data-lq-contrast"),
              os: matchMedia("(prefers-contrast: more)").matches,
              forced: matchMedia("(forced-colors: active)").matches,
            }
          })
          await page.screenshot({ path: testInfo.outputPath(`${mode}.png`), fullPage: true })
        }
        // Compare real rendered foreground/fill pairs, including opaque backgrounds.
        const pair = (mode: string) => {
          const value = receipts[mode] as { color: string; background: string; semanticColors: Record<string, string> }
          return { color: value.color, background: value.background, semanticColors: value.semanticColors }
        }
        expect(pair("app")).toEqual(pair("os"))
        page = livePage
        if (theme === "light") {
          await page.emulateMedia({ forcedColors: "none", contrast: "no-preference" })
          await expect.poll(() => color("Custom HC")).toBe("rgb(16, 32, 48)")
          await expect.poll(() => color("Custom normal")).toBe("rgb(48, 80, 112)")
        }
        await Promise.all(contexts.map((context) => context.close()))
        await testInfo.attach("computed-colors", {
          body: JSON.stringify(receipts, null, 2),
          contentType: "application/json",
        })
      },
    )
  }
}
