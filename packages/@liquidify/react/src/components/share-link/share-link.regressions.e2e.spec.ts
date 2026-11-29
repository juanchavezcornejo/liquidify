import AxeBuilder from "@axe-core/playwright"
import { expect, test } from "@playwright/test"

// Mutation-Probe: remove the HC label rules; WebKit reports the original
// accent-on-accent pair below 4.5:1 in both high-contrast presentations.
const selector = '.lq-button[data-variant="translucent"]'

for (const theme of ["light", "dark"] as const) {
  for (const width of [320, 1280]) {
    test(
      `translucent ShareLink uses HC label tokens (${theme}, ${width})`,
      { tag: ["@safari", "@firefox"] },
      async ({ browser }, testInfo) => {
        let normalGeometry: unknown
        const receipts: unknown[] = []
        for (const mode of ["normal", "os", "app"] as const) {
          // Set media before navigation: Firefox can leave existing CSS rules
          // stale when prefers-contrast is emulated on a live document.
          const context = await browser.newContext({
            viewport: { width, height: 900 },
            colorScheme: theme,
            contrast: mode === "os" ? "more" : "no-preference",
            reducedMotion: "reduce",
          })
          try {
            const page = await context.newPage()
            await page.goto(
              `/iframe.html?id=controls-sharelink--default&viewMode=story&globals=labTheme:${theme};labContrast:${mode === "app" ? "on" : "auto"};labBackground:none`,
            )
            await page.locator('[data-lab-background="none"]').waitFor({ state: "attached" })
            // The lab paints its solid background in a fixed negative-z pane.
            // Match the document canvas to it so axe can resolve translucent
            // backgrounds without assuming a white canvas in the dark theme.
            await page.evaluate(() => {
              const backdrop = document.querySelector('[data-lab-background="none"]')
              if (!backdrop) throw new Error("Missing solid background fixture")
              document.body.style.backgroundColor = getComputedStyle(backdrop).backgroundColor
            })
            const controls = page.locator(selector)
            await expect(controls).toHaveCount(14) // default accent + all 13 explicit tints
            await page.evaluate(() => document.fonts.ready)
            const state = await page.evaluate(
              ({ selector, theme, mode }) => {
                const canvas = document.createElement("canvas")
                canvas.width = canvas.height = 1
                const ctx = canvas.getContext("2d")
                if (!ctx) throw new Error("Missing colour measurement context")
                type RGB = readonly [number, number, number]
                type RGBA = readonly [number, number, number, number]
                const rgba = (value: string): RGBA => {
                  ctx.clearRect(0, 0, 1, 1)
                  ctx.fillStyle = value
                  ctx.fillRect(0, 0, 1, 1)
                  const [r = 0, g = 0, b = 0, a = 0] = ctx.getImageData(0, 0, 1, 1).data
                  return [r / 255, g / 255, b / 255, a / 255]
                }
                const linear = (value: number) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4)
                const luminance = (rgb: RGB) =>
                  linear(rgb[0]) * 0.2126 + linear(rgb[1]) * 0.7152 + linear(rgb[2]) * 0.0722
                const compositeOver = (fg: RGBA, bg: RGB): RGB => [
                  fg[0] * fg[3] + bg[0] * (1 - fg[3]),
                  fg[1] * fg[3] + bg[1] * (1 - fg[3]),
                  fg[2] * fg[3] + bg[2] * (1 - fg[3]),
                ]
                const backdrop = document.querySelector('[data-lab-background="none"]')
                if (!backdrop) throw new Error("Missing solid background fixture")
                const backdropColor = getComputedStyle(backdrop).backgroundColor
                const base = rgba(backdropColor)
                const controls = Array.from(document.querySelectorAll(selector)).map((el) => {
                  const s = getComputedStyle(el)
                  const reference = document.createElement("span")
                  reference.style.color =
                    mode !== "normal"
                      ? "light-dark(var(--lq-color-label-primary-ic-light), var(--lq-color-label-primary-ic-dark))"
                      : el.getAttribute("data-tint") === "gray"
                        ? "light-dark(var(--lq-color-system-gray-1-default-light), var(--lq-color-system-gray-1-default-dark))"
                        : "var(--lq-tint-current, var(--lq-color-action-primary))"
                  el.append(reference)
                  const expected = getComputedStyle(reference).color
                  reference.remove()
                  const bg = rgba(s.backgroundColor)
                  const composite = compositeOver(bg, [base[0], base[1], base[2]])
                  const fg = rgba(s.color)
                  const visibleForeground = compositeOver(fg, composite)
                  const a = luminance(visibleForeground)
                  const b = luminance(composite)
                  return {
                    tint: el.getAttribute("data-tint") ?? "default",
                    color: s.color,
                    expected,
                    background: s.backgroundColor,
                    border: s.borderColor,
                    outline: s.outline,
                    contrast: (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05),
                    app: el.getAttribute("data-glass-contrast"),
                    geometry: {
                      width: el.getBoundingClientRect().width,
                      height: el.getBoundingClientRect().height,
                      padding: s.padding,
                      radius: s.borderRadius,
                      backdrop: s.backdropFilter,
                      filter: s.filter,
                      shadow: s.boxShadow,
                      font: s.fontSize,
                      weight: s.fontWeight,
                    },
                  }
                })
                return { theme, mode, backdropColor, os: matchMedia("(prefers-contrast: more)").matches, controls }
              },
              { selector, theme, mode },
            )
            receipts.push(state)
            expect(state.os).toBe(mode === "os")
            const geometry = state.controls.map((control) => control.geometry)
            if (mode === "normal") normalGeometry = geometry
            else expect(geometry).toEqual(normalGeometry)
            for (const control of state.controls) {
              expect(control.color, `${mode}: ${control.tint} resolves its colour tokens`).toBe(control.expected)
              expect(control.app).toBe(mode === "app" ? "on" : null)
              if (mode !== "normal") expect(control.contrast, `${mode}: ${control.tint}`).toBeGreaterThanOrEqual(4.5)
            }
            const axe = await new AxeBuilder({ page }).include(selector).analyze()
            await testInfo.attach(`${mode}-axe.json`, {
              body: JSON.stringify(axe, null, 2),
              contentType: "application/json",
            })
            if (mode !== "normal") expect(axe.violations.filter((v) => v.id === "color-contrast")).toEqual([])
            await page.screenshot({ path: testInfo.outputPath(`${mode}.png`), fullPage: true })
          } finally {
            await context.close()
          }
        }
        await testInfo.attach("computed-colours.json", {
          body: JSON.stringify(receipts, null, 2),
          contentType: "application/json",
        })
      },
    )
  }
}
