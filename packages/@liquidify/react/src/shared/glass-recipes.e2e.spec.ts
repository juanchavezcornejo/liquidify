import { expect, test } from "@playwright/test"

// Mutation-Probe: remove the increased-contrast opaque fill or palette remap.
// The black/white/gradient text contrast assertions then fail in app/OS mode.
for (const scheme of ["light", "dark"] as const) {
  for (const material of ["regular", "clear", "frosted"] as const) {
    for (const mode of ["normal", "app", "os", "forced"] as const) {
      test(`glass recipe ${scheme} ${material} ${mode}`, { tag: ["@browser-matrix"] }, async ({ page }, info) => {
        await page.emulateMedia({
          colorScheme: scheme,
          contrast: mode === "os" ? "more" : "no-preference",
          forcedColors: mode === "forced" ? "active" : "none",
          reducedMotion: "reduce",
        })
        const args = `scheme:${scheme};material:${material};level:${mode === "app" ? "on" : "auto"}`
        await page.goto(
          `/iframe.html?id=internal-glass-contrast--recipe&viewMode=story&globals=labTheme:${scheme};labBackground:none;labContrast:auto&args=${args}`,
        )
        const surface = page.getByTestId("recipe")
        await expect(surface).toBeVisible()
        await expect(surface).toHaveAttribute("data-glass-material", material)
        await page.evaluate(() => document.fonts.ready)
        await page.addStyleTag({
          content:
            ".lq-contrast-recipe{padding:24px;width:360px}body{margin:20px!important}#storybook-root{background:transparent!important}",
        })
        const records = []
        for (const [background, value] of [
          ["white", "#fff"],
          ["black", "#000"],
          ["gradient", "linear-gradient(90deg,#193859,#f8e8cb)"],
        ]) {
          await page.locator("[data-lab-background]").evaluateAll((els, value) => {
            if (!els.length) throw new Error("Missing lab backdrop")
            for (const el of els) (el as HTMLElement).style.setProperty("background", value ?? "", "important")
          }, value)
          const action = page.getByRole("button", { name: "Focus action" })
          await action.focus()
          await page.keyboard.press("Shift")
          await expect(action).toBeFocused()
          const visible = await action.evaluate(
            (el) => el.matches(":focus-visible") && parseFloat(getComputedStyle(el).outlineWidth) > 0,
          )
          expect(visible).toBe(true)
          const fields = await page
            .locator('[data-testid="primary"],[data-testid="secondary"],[data-testid="control"]')
            .evaluateAll((els) =>
              els.map((el) => {
                const s = getComputedStyle(el),
                  box = el.getBoundingClientRect()
                return {
                  name: el.getAttribute("data-testid"),
                  color: s.color,
                  box: { x: box.x, y: box.y, width: box.width, height: box.height },
                }
              }),
            )
          const focus = await action.evaluate((el) => {
            const s = getComputedStyle(el),
              b = el.getBoundingClientRect()
            return {
              color: s.outlineColor,
              width: parseFloat(s.outlineWidth),
              offset: parseFloat(s.outlineOffset),
              box: { x: b.x, y: b.y, width: b.width, height: b.height },
            }
          })
          await page.screenshot({ path: info.outputPath(`${background}-visible.png`) })
          await page
            .addStyleTag({
              content:
                '[data-testid="primary"],[data-testid="secondary"],[data-testid="control"]{color:transparent!important}',
            })
            .then((handle) => handle.evaluate((el) => ((el as HTMLStyleElement).id = "hide-text")))
          // The sample boxes above use CSS pixels, even on a high-DPI browser.
          const png = await page.screenshot({ scale: "css", path: info.outputPath(`${background}-background.png`) })
          await page.locator("#hide-text").evaluate((el) => el.remove())
          const samples = await page.evaluate(
            async ({ png, fields, focus }) => {
              const image = new Image()
              image.src = `data:image/png;base64,${png}`
              await image.decode()
              const canvas = document.createElement("canvas")
              canvas.width = image.width
              canvas.height = image.height
              const ctx = canvas.getContext("2d")
              if (!ctx) throw new Error("Missing sample canvas context")
              ctx.drawImage(image, 0, 0)
              const color = (value: string) => {
                const c = document.createElement("canvas"),
                  x = c.getContext("2d")
                if (!x) throw new Error("Missing color canvas context")
                x.fillStyle = value
                x.fillRect(0, 0, 1, 1)
                return Array.from(x.getImageData(0, 0, 1, 1).data)
              }
              const luminance = (rgb: number[]) =>
                rgb.slice(0, 3).reduce((sum, v, i) => {
                  const c = v / 255
                  return (
                    sum + (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4) * ([0.2126, 0.7152, 0.0722][i] ?? 0)
                  )
                }, 0)
              const ratio = (foreground: string, x: number, y: number) => {
                const bg = Array.from(ctx.getImageData(Math.round(x), Math.round(y), 1, 1).data)
                const fg = color(foreground),
                  alpha = (fg[3] ?? 255) / 255
                const a = luminance(fg.map((v, i) => v * alpha + (bg[i] ?? 0) * (1 - alpha))),
                  b = luminance(bg)
                return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
              }
              return {
                text: fields.map((f) => ({
                  ...f,
                  minimum: Math.min(
                    ...[0.2, 0.5, 0.8].flatMap((x) =>
                      [0.25, 0.5, 0.75].map((y) =>
                        ratio(f.color, f.box.x + f.box.width * x, f.box.y + f.box.height * y),
                      ),
                    ),
                  ),
                })),
                focusMinimum: Math.min(
                  ...[0.25, 0.5, 0.75].map((y) =>
                    ratio(
                      focus.color,
                      focus.box.x - focus.offset - focus.width - 1,
                      focus.box.y + focus.box.height * y,
                    ),
                  ),
                ),
                forced: matchMedia("(forced-colors: active)").matches,
                os: matchMedia("(prefers-contrast: more)").matches,
                fill: getComputedStyle(document.querySelector('[data-testid="recipe"]') as HTMLElement).backgroundColor,
              }
            },
            { png: png.toString("base64"), fields, focus },
          )
          records.push({ scheme, material, mode, background, visible, ...samples })
          if (mode === "os") expect(samples.os).toBe(true)
          if (mode === "app" || mode === "os") {
            for (const field of samples.text)
              expect(field.minimum, `${background}: ${field.name}`).toBeGreaterThanOrEqual(4.5)
            expect(samples.focusMinimum, background).toBeGreaterThanOrEqual(3)
          } else if (mode === "normal" && background === (scheme === "light" ? "white" : "black")) {
            expect(samples.text.find((f) => f.name === "primary")?.minimum).toBeGreaterThanOrEqual(4.5)
          }
          // Forced-colors screenshots are retained, but transparency sampling can
          // be overridden by system colors and is not numerical contrast proof.
        }
        await info.attach("recipe-measurements", {
          body: JSON.stringify(records, null, 2),
          contentType: "application/json",
        })
      })
    }
  }
}
