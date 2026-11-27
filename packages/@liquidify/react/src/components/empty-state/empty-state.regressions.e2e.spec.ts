import { expect, test } from "@playwright/test"

const STORY = "/iframe.html?id=internal-emptystate-reflow--default&viewMode=story"
const MODES = ["normal", "os-increased", "app-increased", "forced-colors"] as const

// Mutation-Probe: remove the body inline-size bounds/overflow-wrap or the title/description
// max-inline-size rules in styles.css, then recompose CSS: long-copy geometry assertions fail.
test.describe("EmptyState reflow", { tag: "@browser-matrix" }, () => {
  for (const theme of ["light", "dark"] as const) {
    for (const mode of MODES) {
      test(`${theme}, ${mode}: preserves all copy and custom descriptions`, async ({ page }, testInfo) => {
        await page.emulateMedia({
          colorScheme: theme,
          contrast: mode === "os-increased" ? "more" : "no-preference",
          forcedColors: mode === "forced-colors" ? "active" : "none",
          reducedMotion: "reduce",
        })
        const globals = `labTheme:${theme};labContrast:${mode === "app-increased" ? "on" : "auto"};labBackground:none`
        await page.setViewportSize({ width: 320, height: 900 })
        await page.goto(`${STORY}&globals=${globals}`)
        const fixture = page.getByTestId("empty-state-reflow")
        await expect(fixture).toBeVisible()
        if (mode === "app-increased") {
          await expect(fixture.getByRole("button", { name: "Add bookmark" })).toHaveAttribute(
            "data-glass-contrast",
            "on",
          )
        }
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
          await page.setViewportSize({ width, height: 900 })
          for (const textSize of [100, 200]) {
            await page.evaluate((size) => {
              document.documentElement.style.fontSize = `${size}%`
            }, textSize)
            await page.evaluate(() => document.fonts.ready)
            const geometry = await fixture.evaluate((root) => ({
              viewport: innerWidth,
              documentWidth: document.documentElement.scrollWidth,
              nodes: [...root.querySelectorAll<HTMLElement>(".lq-empty-state-title, .lq-empty-state-description")].map(
                (node) => {
                  const rect = node.getBoundingClientRect(),
                    style = getComputedStyle(node)
                  return {
                    text: node.textContent,
                    x: rect.x,
                    right: rect.right,
                    width: rect.width,
                    scrollWidth: node.scrollWidth,
                    clientWidth: node.clientWidth,
                    color: style.color,
                    background: style.backgroundColor,
                    border: style.borderColor,
                    outline: style.outline,
                    fontSize: style.fontSize,
                    direction: style.direction,
                  }
                },
              ),
            }))
            captures.push({ width, textSize, activation, geometry })
            expect(geometry.documentWidth).toBeLessThanOrEqual(width + 1)
            for (const node of geometry.nodes) {
              expect(node.x, node.text ?? "").toBeGreaterThanOrEqual(-1)
              expect(node.right, node.text ?? "").toBeLessThanOrEqual(width + 1)
              expect(node.scrollWidth, node.text ?? "").toBeLessThanOrEqual(node.clientWidth + 1)
            }
          }
        }
        await expect(fixture.getByRole("link", { name: "Read the bookmarking guide" })).toBeVisible()
        const minimal = fixture.getByRole("region", { name: "Minimal content" })
        await expect(minimal.locator(".lq-empty-state-description, .lq-empty-state-actions")).toHaveCount(0)
        await expect(
          fixture.getByRole("region", { name: "Numeric description" }).locator(".lq-empty-state-description"),
        ).toHaveText("0")
        expect(
          await page.getByTestId("empty-state-custom-grid").evaluate((node) => getComputedStyle(node).display),
        ).toBe("grid")
        await testInfo.attach("computed-reflow.json", {
          body: JSON.stringify(captures, null, 2),
          contentType: "application/json",
        })
        await page.setViewportSize({ width: 320, height: 900 })
        await testInfo.attach("enlarged-text.png", {
          body: await page.screenshot({ fullPage: true }),
          contentType: "image/png",
        })
      })
    }
  }
})
