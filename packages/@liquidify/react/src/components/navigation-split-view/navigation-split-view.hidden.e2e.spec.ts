import { expect, test } from "@playwright/test"

const story = "/iframe.html?id=controls-navigationsplitview--hidden-attribute&viewMode=story"

for (const width of [390, 1280]) {
  for (const theme of ["light", "dark"] as const) {
    for (const mode of ["normal", "os-increased", "app-increased", "forced-colors"] as const) {
      test(`native split hidden ${width}/${theme}/${mode} retains drafts @browser-matrix`, async ({
        page,
      }, testInfo) => {
        await page.setViewportSize({ width, height: 900 })
        await page.emulateMedia({
          colorScheme: theme,
          contrast: mode === "os-increased" ? "more" : "no-preference",
          forcedColors: mode === "forced-colors" ? "active" : "none",
        })
        await page.goto(`${story}&globals=labTheme:${theme};labContrast:${mode === "app-increased" ? "on" : "auto"}`)
        const root = page.locator("#hidden-split-view")
        await expect(root).toHaveAttribute("data-scroll-layout", width === 390 ? "compact" : "wide")
        expect(
          await page.evaluate(() => ({
            dark: matchMedia("(prefers-color-scheme: dark)").matches,
            increased: matchMedia("(prefers-contrast: more)").matches,
            forced: matchMedia("(forced-colors: active)").matches,
          })),
        ).toEqual({ dark: theme === "dark", increased: mode === "os-increased", forced: mode === "forced-colors" })
        if (mode === "app-increased") {
          await expect(page.getByRole("button", { name: "Hide split view", exact: true })).toHaveAttribute(
            "data-glass-contrast",
            "on",
          )
        }
        const field = page.getByRole("textbox", { name: "Split draft", exact: true })
        const native = page.getByRole("textbox", { name: "Native split draft", exact: true })
        const outside = page.getByRole("textbox", { name: "Outside split draft", exact: true })
        await field.fill("retained split draft")
        await native.fill("retained native draft")
        const node = await field.elementHandle()
        await page.getByRole("button", { name: "Hide split view", exact: true }).click()
        const styles = await page.locator("#hidden-split-view, #native-split-view").evaluateAll((elements) =>
          elements.map((element) => {
            const style = getComputedStyle(element)
            const rect = element.getBoundingClientRect()
            return {
              id: element.id,
              hidden: element.hasAttribute("hidden"),
              display: style.display,
              width: rect.width,
              height: rect.height,
              color: style.color,
              background: style.backgroundColor,
              border: style.borderColor,
              outline: style.outline,
            }
          }),
        )
        await testInfo.attach("hidden-native-comparison", {
          body: JSON.stringify(styles),
          contentType: "application/json",
        })
        for (const style of styles) {
          expect(style.hidden).toBe(true)
          expect(style.display).toBe("none")
          expect(style.width).toBe(0)
          expect(style.height).toBe(0)
        }
        expect(await node?.evaluate((element) => element.isConnected)).toBe(true)
        await outside.focus()
        for (const selector of ["#hidden-split-view input", "#native-split-view input"]) {
          await page.locator(selector).evaluate((element) => (element as HTMLInputElement).focus())
          await expect(outside).toBeFocused()
        }
        for (let step = 0; step < 12; step++) {
          await page.keyboard.press("Tab")
          expect(
            await page.evaluate(
              () => document.activeElement?.closest("#hidden-split-view, #native-split-view")?.id ?? null,
            ),
          ).toBeNull()
        }
        await page.getByRole("button", { name: "Show split view", exact: true }).click()
        await expect(root).toBeVisible()
        await expect(field).toHaveValue("retained split draft")
        await expect(native).toHaveValue("retained native draft")
        expect(await node?.evaluate((element) => element === document.querySelector("#hidden-split-view input"))).toBe(
          true,
        )
        await field.focus()
        await expect(field).toBeFocused()
        await page.getByRole("button", { name: "Split action", exact: true }).click()
        await expect(page.getByLabel("Split actions", { exact: true })).toHaveText("1")
      })
    }

    test(`split until-found matches native ${width}/${theme} @browser-matrix`, async ({ page }, testInfo) => {
      await page.setViewportSize({ width, height: 900 })
      await page.emulateMedia({ colorScheme: theme })
      await page.goto(`${story}&globals=labTheme:${theme}`)
      const root = page.locator("#hidden-split-view")
      const native = page.locator("#native-split-view")
      await expect(root).toBeVisible()
      // React's native attribute types accept boolean hidden; exercise the DOM's string state directly.
      for (const element of [root, native]) {
        await element.evaluate((node) => node.setAttribute("hidden", "UnTiL-FoUnD"))
      }
      const baseline = await native.evaluate((node) => ({
        display: getComputedStyle(node).display,
        contentVisibility: getComputedStyle(node).contentVisibility,
      }))
      await testInfo.attach("native-until-found-support", {
        body: JSON.stringify(baseline),
        contentType: "application/json",
      })
      if (baseline.contentVisibility === "hidden") {
        await expect(root).not.toHaveCSS("display", "none")
        await expect(root).toHaveCSS("content-visibility", "hidden")
        for (const owner of ["split", "native"] as const) {
          await page.getByRole("link", { name: `Reveal ${owner} fragment`, exact: true }).click()
          await expect(owner === "split" ? root : native).not.toHaveAttribute("hidden")
        }
      } else {
        // An unsupported browser's native fallback is evidence, not a simulated reveal pass.
        expect(baseline.display).toBe("none")
        await testInfo.attach("split-until-found-fallback", {
          body: JSON.stringify(await root.evaluate((node) => ({ display: getComputedStyle(node).display }))),
          contentType: "application/json",
        })
      }
    })
  }
}

for (const columns of ["two", "three"] as const) {
  for (const dir of ["ltr", "rtl"] as const) {
    for (const theme of ["light", "dark"] as const) {
      test(`custom sidebar wrapper ${columns}/${dir}/${theme} @browser-matrix`, async ({ page }, testInfo) => {
        await page.emulateMedia({ colorScheme: theme, reducedMotion: "reduce" })
        await page.setViewportSize({ width: 390, height: 900 })
        await page.goto(
          `/iframe.html?id=controls-navigationsplitview--${columns}-columns&viewMode=story&globals=labTheme:${theme}`,
        )
        await page.locator(".lq-adaptive-app").evaluate((node, direction) => node.setAttribute("dir", direction), dir)
        const heading = page.getByRole("heading", { name: "Folders", exact: true })
        const opener = page.getByRole("button", {
          name: columns === "two" ? "Open document" : "Open folder",
          exact: true,
        })
        for (const width of [390, 1280]) {
          await page.setViewportSize({ width, height: 900 })
          await expect(page.locator(".lq-adaptive-app")).toHaveAttribute(
            "data-scroll-layout",
            width === 390 ? "compact" : "wide",
          )
          await expect(heading).toBeVisible()
          const geometry = await heading.evaluate((node) => {
            const wrapper = node.parentElement
            const button = wrapper?.querySelector("button")
            if (!wrapper || !button) throw new Error("Missing sidebar wrapper or action")
            const h = node.getBoundingClientRect()
            const w = wrapper.getBoundingClientRect()
            const b = button.getBoundingClientRect()
            const style = getComputedStyle(wrapper)
            return {
              direction: style.flexDirection,
              overflow: style.overflowY,
              heading: {
                left: h.left,
                right: h.right,
                bottom: h.bottom,
                clipped: node.scrollWidth > node.clientWidth + 1,
              },
              wrapper: { left: w.left, right: w.right, height: w.height },
              button: { top: b.top, height: b.height },
            }
          })
          await testInfo.attach(`sidebar-${width}`, { body: JSON.stringify(geometry), contentType: "application/json" })
          expect(geometry.direction).toBe("column")
          expect(geometry.overflow).toBe("auto")
          expect(geometry.heading.clipped).toBe(false)
          expect(geometry.heading.left).toBeGreaterThanOrEqual(geometry.wrapper.left - 1)
          expect(geometry.heading.right).toBeLessThanOrEqual(geometry.wrapper.right + 1)
          expect(geometry.button.top).toBeGreaterThanOrEqual(geometry.heading.bottom)
          expect(geometry.button.height).toBeLessThan(geometry.wrapper.height / 2)
        }
        await page.screenshot({ path: testInfo.outputPath("wide-sidebar.png") })
        await page.setViewportSize({ width: 390, height: 900 })
        await expect(page.locator(".lq-adaptive-app")).toHaveAttribute("data-scroll-layout", "compact")
        await opener.focus()
        await page.keyboard.press("Enter")
        if (columns === "three") {
          await expect(page.getByRole("heading", { name: "Documents", exact: true })).toBeFocused()
          await page.getByRole("button", { name: "Open document", exact: true }).press("Enter")
        }
        await expect(page.getByRole("heading", { name: "Document", exact: true })).toBeFocused()
        await page.getByRole("button", { name: "Back", exact: true }).press("Enter")
        if (columns === "three") {
          await expect(page.getByRole("button", { name: "Open document", exact: true })).toBeFocused()
          await page.getByRole("button", { name: "Back", exact: true }).press("Enter")
        }
        await expect(opener).toBeFocused()
      })
    }
  }
}
