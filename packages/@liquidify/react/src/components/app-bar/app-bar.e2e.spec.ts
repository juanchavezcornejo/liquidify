import { expect, test } from "@playwright/test"
import { expectForcedColorsFocusRing } from "../../test-utils/forced-colors"

const hiddenStory = "/iframe.html?id=presentational-appbar--hidden-attribute&viewMode=story"

for (const theme of ["light", "dark"] as const) {
  for (const mode of ["normal", "os-increased", "app-increased", "forced-colors"] as const) {
    test(`native hidden preserves drafts in ${theme}/${mode} @browser-matrix`, async ({ page }, testInfo) => {
      await page.emulateMedia({
        colorScheme: theme,
        contrast: mode === "os-increased" ? "more" : "no-preference",
        forcedColors: mode === "forced-colors" ? "active" : "none",
      })
      await page.goto(
        `${hiddenStory}&globals=labTheme:${theme};labContrast:${mode === "app-increased" ? "on" : "auto"}`,
      )
      const outside = page.getByRole("textbox", { name: "Outside bar draft", exact: true })
      await expect(outside).toBeVisible()
      expect(
        await page.evaluate(() => ({
          dark: matchMedia("(prefers-color-scheme: dark)").matches,
          increased: matchMedia("(prefers-contrast: more)").matches,
          forced: matchMedia("(forced-colors: active)").matches,
        })),
      ).toEqual({ dark: theme === "dark", increased: mode === "os-increased", forced: mode === "forced-colors" })
      if (mode === "app-increased") {
        await expect(page.getByRole("button", { name: "Hide top bar", exact: true })).toHaveAttribute(
          "data-glass-contrast",
          "on",
        )
      }

      const drafts = []
      for (const placement of ["top", "bottom"] as const) {
        const label = placement === "top" ? "Top" : "Bottom"
        const field = page.locator(`#hidden-${placement}-bar input`)
        await field.fill(`${placement} edited`)
        drafts.push({ placement, label, field, node: await field.elementHandle() })
        await page.getByRole("button", { name: `Hide ${placement} bar`, exact: true }).click()
      }

      const styles = await page
        .locator("#hidden-top-bar, #hidden-bottom-bar, #native-top-bar, #native-bottom-bar")
        .evaluateAll((elements) =>
          elements.map((element) => {
            const style = getComputedStyle(element)
            const rect = element.getBoundingClientRect()
            return {
              id: element.id,
              hidden: element.hasAttribute("hidden"),
              display: style.display,
              color: style.color,
              background: style.backgroundColor,
              border: style.borderColor,
              outline: style.outline,
              colorScheme: style.colorScheme,
              width: rect.width,
              height: rect.height,
            }
          }),
        )
      await testInfo.attach("hidden-computed-styles", { body: JSON.stringify(styles), contentType: "application/json" })
      for (const style of styles) {
        expect(style.hidden).toBe(true)
        expect(style.display).toBe("none")
        expect(style.width).toBe(0)
        expect(style.height).toBe(0)
      }
      for (const { placement, field, node } of drafts) {
        expect(await node?.evaluate((element) => element.isConnected)).toBe(true)
        await outside.focus()
        await field.evaluate((element) => element.focus())
        await expect(outside).toBeFocused()
        await page
          .locator(`#native-${placement}-bar input`)
          .evaluate((element) => (element as HTMLInputElement).focus())
        await expect(outside).toBeFocused()
      }
      // Compare membership rather than assuming macOS Tab stops at native buttons.
      for (let step = 0; step < 12; step++) {
        await page.keyboard.press("Tab")
        expect(
          await page.evaluate(
            () =>
              document.activeElement?.closest(
                "#hidden-top-bar, #hidden-bottom-bar, #native-top-bar, #native-bottom-bar",
              )?.id ?? null,
          ),
        ).toBeNull()
      }
      for (const { placement, label, field, node } of drafts) {
        await page.getByRole("button", { name: `Show ${placement} bar`, exact: true }).click()
        await expect(page.locator(`#hidden-${placement}-bar`)).toBeVisible()
        await expect(field).toHaveValue(`${placement} edited`)
        expect(
          await node?.evaluate(
            (element, id) => element === document.querySelector(`#${id} input`),
            `hidden-${placement}-bar`,
          ),
        ).toBe(true)
        await field.focus()
        await expect(field).toBeFocused()
        await page.getByRole("button", { name: `${label} action`, exact: true }).click()
      }
      await expect(page.getByLabel("Bar actions", { exact: true })).toHaveText("2")
    })
  }

  for (const placement of ["top", "bottom"] as const) {
    test(`hidden until-found matches native ${placement}/${theme} @browser-matrix`, async ({ page }, testInfo) => {
      await page.emulateMedia({ colorScheme: theme })
      await page.goto(`${hiddenStory}&globals=labTheme:${theme}`)
      const bar = page.locator(`#hidden-${placement}-bar`)
      const native = page.locator(`#native-${placement}-bar`)
      await expect(bar).toBeVisible()
      // Current React HTMLAttributes types accept boolean hidden; exercise the DOM contract directly.
      for (const element of [bar, native]) await element.evaluate((node) => node.setAttribute("hidden", "UnTiL-FoUnD"))
      const baseline = await native.evaluate((node) => ({
        display: getComputedStyle(node).display,
        contentVisibility: getComputedStyle(node).contentVisibility,
      }))
      await testInfo.attach("native-until-found-support", {
        body: JSON.stringify(baseline),
        contentType: "application/json",
      })
      if (baseline.contentVisibility === "hidden") {
        await expect(bar).not.toHaveCSS("display", "none")
        await expect(bar).toHaveCSS("content-visibility", "hidden")
        for (const owner of ["native", "AppBar"] as const) {
          const target = owner === "native" ? native : bar
          await page.getByRole("link", { name: `Reveal ${owner} ${placement} fragment`, exact: true }).click()
          await expect(target).not.toHaveAttribute("hidden")
          await expect(target.locator("input")).toBeVisible()
        }
      } else {
        expect(baseline.display).toBe("none")
        await expect(bar).toHaveCSS("display", "none")
      }
    })
  }
}

test("AppBar is usable through its public composition @browser-matrix", async ({ page }) => {
  await page.goto("/iframe.html?id=presentational-appbar--default&viewMode=story")
  await expect(page.getByRole("banner")).toBeVisible()
})

test("composed controls retain forced-colors focus", async ({ page }) => {
  await page.goto("/iframe.html?id=presentational-appbar--default&viewMode=story")
  await expectForcedColorsFocusRing(page, page.getByRole("button", { name: "Back", exact: true }))
})

for (const state of ["focused", "disabled"] as const) {
  test(`composed controls ${state} @visual`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.emulateMedia({ reducedMotion: "reduce", colorScheme: "light" })
    const variant = state === "disabled" ? "disabled-controls" : "default"
    await page.goto(`/iframe.html?id=presentational-appbar--${variant}&viewMode=story`)
    const control = page.getByRole("button", { name: "Back", exact: true })
    if (state === "focused") {
      await page.keyboard.press("Tab")
      await control.focus()
      await expect(control).toBeFocused()
    } else {
      await expect(control).toBeDisabled()
    }
    await expect(page).toHaveScreenshot(`app-bar-${state}.png`, { maxDiffPixelRatio: 0.002, maxDiffPixels: 50 })
  })
}
