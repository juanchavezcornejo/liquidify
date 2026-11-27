import AxeBuilder from "@axe-core/playwright"
import { expect, test } from "@playwright/test"

const STORY = "/iframe.html?id=internal-divider-contrast--default&viewMode=story"
const MODES = ["normal", "os-increased", "app-increased", "forced-colors"] as const

// Mutation-Probe: remove the Divider forced-colors strokes or -ic palette rules;
// the computed stroke/palette assertions fail without updating screenshots.
test.describe("Divider preference regressions", { tag: "@browser-matrix" }, () => {
  for (const theme of ["light", "dark"] as const) {
    for (const mode of MODES) {
      test(`${theme}, ${mode}: palette, geometry and provider scope`, async ({ page }, testInfo) => {
        await page.emulateMedia({
          colorScheme: theme,
          contrast: mode === "os-increased" ? "more" : "no-preference",
          forcedColors: mode === "forced-colors" ? "active" : "none",
        })
        await page.goto(
          `${STORY}&globals=labTheme:${theme};labContrast:${mode === "app-increased" ? "on" : "auto"};labBackground:none`,
        )
        const fixture = page.getByTestId("divider-contrast")
        await expect(fixture).toBeVisible()
        const activation = await page.evaluate(() => ({
          dark: matchMedia("(prefers-color-scheme: dark)").matches,
          contrast: matchMedia("(prefers-contrast: more)").matches,
          forced: matchMedia("(forced-colors: active)").matches,
        }))
        expect(activation).toEqual({
          dark: theme === "dark",
          contrast: mode === "os-increased",
          forced: mode === "forced-colors",
        })
        const captures = []
        for (const width of [320, 1280]) {
          await page.setViewportSize({ width, height: 1100 })
          const data = await fixture.locator(".lq-divider").evaluateAll((rules) =>
            rules.map((rule) => {
              const style = getComputedStyle(rule),
                rect = rule.getBoundingClientRect()
              return {
                scope: rule.closest("section")?.getAttribute("data-testid"),
                orientation: rule.getAttribute("aria-orientation"),
                contrast: rule.getAttribute("data-glass-contrast"),
                background: style.backgroundColor,
                color: style.color,
                parentBackground: getComputedStyle(rule.parentElement as Element).backgroundColor,
                borderBlock: style.borderBlockStartWidth,
                borderInline: style.borderInlineStartWidth,
                borderBlockColor: style.borderBlockStartColor,
                borderInlineColor: style.borderInlineStartColor,
                outline: style.outline,
                width: rect.width,
                height: rect.height,
                material: rule.getAttribute("data-glass-material"),
                glass: rule.classList.contains("lq-glass"),
                tabIndex: rule.getAttribute("tabindex"),
              }
            }),
          )
          captures.push({ width, activation, rules: data })
          for (const rule of data) {
            expect(rule.material).toBeNull()
            expect(rule.glass).toBe(false)
            expect(rule.tabIndex).toBeNull()
            if (rule.orientation === "horizontal") expect(rule.height).toBe(1)
            else {
              expect(rule.width).toBe(1)
              expect(rule.height).toBe(44)
            }
            if (mode === "forced-colors") {
              expect(rule.orientation === "horizontal" ? rule.borderBlock : rule.borderInline).toBe("1px")
              expect(rule.orientation === "horizontal" ? rule.borderBlockColor : rule.borderInlineColor).not.toBe(
                rule.background,
              )
            } else {
              const increased =
                mode === "os-increased" ||
                (mode === "app-increased" && ["divider-standalone", "divider-glass"].includes(rule.scope ?? ""))
              expect(rule.background).toBe(
                theme === "light"
                  ? increased
                    ? "rgb(199, 199, 203)"
                    : "rgb(199, 199, 204)"
                  : increased
                    ? "rgb(68, 68, 70)"
                    : "rgb(72, 72, 74)",
              )
            }
          }
        }
        const dynamic = page.getByTestId("divider-dynamic").getByRole("separator").first()
        const node = await dynamic.elementHandle()
        await page.getByRole("button", { name: "Toggle local contrast" }).click()
        await expect(dynamic).toHaveAttribute("data-glass-contrast", "on")
        expect(await dynamic.evaluate((element, previous) => element === previous, node)).toBe(true)
        await page.getByRole("button", { name: "Toggle local contrast" }).click()
        await expect(dynamic).not.toHaveAttribute("data-glass-contrast")
        const axe = await new AxeBuilder({ page }).include('[data-testid="divider-contrast"] .lq-divider').analyze()
        await testInfo.attach("raw-axe.json", { body: JSON.stringify(axe, null, 2), contentType: "application/json" })
        expect(axe.violations).toEqual([])
        await testInfo.attach("computed-preferences.json", {
          body: JSON.stringify(captures, null, 2),
          contentType: "application/json",
        })
        await testInfo.attach("preferences.png", {
          body: await page.screenshot({ fullPage: true }),
          contentType: "image/png",
        })
      })
    }
  }
})
