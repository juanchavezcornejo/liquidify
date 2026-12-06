// Mutation-Probe: an unbounded pending-focus target breaks the active-cell/value assertions; removing adaptive sizing causes page overflow.

import AxeBuilder from "@axe-core/playwright"
import { expect, test } from "@playwright/test"

const story = "/iframe.html?id=internal-datepicker-regressions--default&viewMode=story"
const day = (n: number) => `[data-date="2021-09-${String(n).padStart(2, "0")}"]`
for (const theme of ["light", "dark"])
  for (const mode of ["normal", "os-increased", "app-increased", "forced-colors"]) {
    test(
      `date focus, selection, contrast and layout ${theme} ${mode}`,
      { tag: ["@safari", "@firefox"] },
      async ({ page }, info) => {
        await page.emulateMedia({
          colorScheme: theme as "light" | "dark",
          contrast: mode === "os-increased" ? "more" : "no-preference",
          forcedColors: mode === "forced-colors" ? "active" : "none",
        })
        await page.setViewportSize({ width: 320, height: 900 })
        await page.goto(`${story}&globals=labTheme:${theme}${mode === "app-increased" ? "&contrast=on" : ""}`)
        await page.locator(day(23)).focus()
        for (let i = 0; i < 6; i++) await page.keyboard.press("ArrowLeft")
        await expect(page.locator(day(20))).toBeFocused()
        await expect(page.locator(day(20))).toHaveAttribute("tabindex", "0")
        await expect(page.getByTestId("date-callbacks")).toHaveText("0")
        await page.keyboard.press("Enter")
        await expect(page.getByTestId("date-value")).toHaveText("20")
        await expect(page.getByTestId("date-callbacks")).toHaveText("1")
        await page.keyboard.press("PageDown")
        await expect(page.locator(day(25))).toBeFocused()
        await page.keyboard.press(" ")
        await expect(page.getByTestId("date-value")).toHaveText("25")
        await expect(page.getByTestId("date-callbacks")).toHaveText("2")
        if (mode !== "forced-colors") {
          await expect(page.locator(`${day(25)}[aria-selected="true"] .lq-text`)).toHaveCSS(
            "color",
            "rgb(255, 255, 255)",
          )
        }
        const axe = await new AxeBuilder({ page }).include(".lq-date-picker").analyze()
        await info.attach("axe-unfiltered", { body: JSON.stringify(axe), contentType: "application/json" })
        expect(axe.violations).toEqual([])
        for (const width of [320, 360, 1280]) {
          await page.setViewportSize({ width, height: 900 })
          expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
        }
        const styles = await page
          .locator(".lq-date-picker,.lq-date-picker-day,.lq-date-picker-day .lq-text")
          .evaluateAll((els) =>
            els.map((el) => {
              const s = getComputedStyle(el)
              return {
                text: el.textContent,
                color: s.color,
                background: s.backgroundColor,
                border: s.borderColor,
                outline: s.outline,
                contrast: el.getAttribute("data-glass-contrast"),
                scheme: s.colorScheme,
              }
            }),
          )
        await info.attach("computed-colors", { body: JSON.stringify(styles), contentType: "application/json" })
        await page.screenshot({ path: info.outputPath("calendar.png"), fullPage: true })
      },
    )
  }
for (const theme of ["light", "dark"] as const) {
  test(`localized week boundaries, ownership, narrow touch targets and available-month repair ${theme}`, {
    tag: ["@safari", "@firefox"],
  }, async ({ browser, baseURL }) => {
    const themedStory = `${story}&globals=labTheme:${theme}`
    const context = await browser.newContext({
      colorScheme: theme,
      baseURL,
      viewport: { width: 320, height: 900 },
      hasTouch: true,
      isMobile: false,
    })
    const page = await context.newPage()
    for (const firstDay of [0, 1, 2, 3, 4, 5, 6])
      for (const dir of ["ltr", "rtl"]) {
        await page.goto(`${themedStory}&bounds=false&firstDay=${firstDay}&dir=${dir}`)
        await page.locator(day(23)).focus()
        const offset = (4 - firstDay + 7) % 7
        await page.keyboard.press("Home")
        await expect(page.locator(day(23 - offset))).toBeFocused()
        await page.locator(day(23)).focus()
        await page.keyboard.press("End")
        await expect(page.locator(day(29 - offset))).toBeFocused()
      }
    for (const ownership of ["uncontrolled", "reject"]) {
      await page.goto(`${themedStory}&ownership=${ownership}&narrow=true`)
      await page.locator(day(23)).focus()
      await page.keyboard.press("Home")
      await page.keyboard.press("Enter")
      await expect(page.getByTestId("date-callbacks")).toHaveText("1")
      await expect(page.locator(day(ownership === "reject" ? 23 : 20))).toHaveAttribute("aria-selected", "true")
      const size = await page.locator(day(20)).boundingBox()
      expect(size?.width).toBeGreaterThanOrEqual(44)
      expect(size?.height).toBeGreaterThanOrEqual(44)
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    }
    await page.goto(`${themedStory}&translated=true&narrow=true`)
    await page.getByRole("button", { name: /mois personnalisé/ }).click()
    await expect(page.getByRole("listbox", { name: "Mois", exact: true })).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    await page.getByRole("button", { name: /mois personnalisé/ }).click()
    await page.locator(day(23)).focus()
    // Update bounds while the day owns focus without moving focus through a click.
    await page.getByRole("button", { name: "Toggle available month" }).evaluate((el: HTMLButtonElement) => el.click())
    await expect(page.getByRole("button", { name: /mois personnalisé/ })).toBeFocused()
    await expect(page.locator('.lq-date-picker [role="gridcell"][tabindex="0"]')).toHaveCount(0)
    await context.close()
  })
}

test("enlarged text and focused days stay inside a narrow calendar", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 1000 })
  for (const theme of ["light", "dark"]) {
    await page.goto(`${story}&translated=true&narrow=true&globals=labTheme:${theme}`)
    await page.addStyleTag({ content: ".lq-date-picker .lq-text { font-size: 200%; line-height: 1.2; }" })
    await page.locator(day(23)).focus()
    await page.keyboard.press("End")
    await expect(page.locator(day(25))).toBeFocused()
    const bounds = await page.locator(day(25)).evaluate((cell) => {
      const box = cell.getBoundingClientRect()
      const calendar = cell.closest(".lq-date-picker")
      if (!calendar) throw new Error("Missing calendar root")
      const root = calendar.getBoundingClientRect()
      return { left: box.left, right: box.right, rootLeft: root.left, rootRight: root.right }
    })
    expect(bounds.left).toBeGreaterThanOrEqual(bounds.rootLeft - 1)
    expect(bounds.right).toBeLessThanOrEqual(bounds.rootRight + 1)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    await page.getByRole("button", { name: /mois personnalisé/ }).click()
    await expect(page.getByRole("listbox", { name: "Mois", exact: true })).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  }
})
