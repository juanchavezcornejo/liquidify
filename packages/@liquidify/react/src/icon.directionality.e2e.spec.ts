// Mutation-Probe: remove the custom glyph's RTL transform: the transformed
// bullet center and matrix assertions fail while physical arrows stay fixed.
import { expect, test } from "@playwright/test"

test.describe("Icon caller-owned directionality", { tag: "@browser-matrix" }, () => {
  for (const theme of ["light", "dark"] as const) {
    for (const width of [320, 1280]) {
      test(`${theme} at ${width}px mirrors only the selected artwork`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 })
        await page.emulateMedia({ colorScheme: theme })
        await page.goto(`iframe.html?id=presentational-icon--directionality&globals=labTheme:${theme}`)

        for (const [scope, direction] of [
          ["LTR icon examples", "ltr"],
          ["RTL icon examples", "rtl"],
          ["Nested LTR icon examples", "ltr"],
        ] as const) {
          const region = page.getByRole("region", { name: scope, exact: true })
          // Use the direct row so the nested LTR scope cannot satisfy RTL assertions.
          const row = region.locator(":scope > div").first()
          const custom = row.getByRole("img", { name: "Text list", exact: true })
          await expect(custom).toBeVisible()
          expect(await custom.evaluate((node) => getComputedStyle(node).direction)).toBe(direction)
          const geometry = await custom.locator("g").evaluate((node) => {
            const group = node as SVGGElement
            const matrix = group.transform.baseVal.consolidate()?.matrix
            const bullet = group.querySelector("circle") as SVGCircleElement
            return {
              a: matrix?.a ?? 1,
              x: matrix ? bullet.cx.baseVal.value * matrix.a + matrix.e : bullet.cx.baseVal.value,
            }
          })
          expect(geometry.a).toBe(direction === "rtl" ? -1 : 1)
          expect(geometry.x).toBe(direction === "rtl" ? 19.5 : 4.5)

          const registered = row.getByRole("img", { name: "Registered list", exact: true })
          await expect(registered.locator("circle").first()).toHaveAttribute("cx", "4.5")
          expect(await registered.evaluate((node) => getComputedStyle(node).transform)).toBe("none")
          for (const [name, path] of [
            ["Physical left", "M14.5 7 9.5 12 14.5 17"],
            ["Physical right", "M9.5 7 14.5 12 9.5 17"],
          ] as const) {
            const arrow = row.getByRole("img", { name, exact: true })
            await expect(arrow.locator("path")).toHaveAttribute("d", path)
            expect(await arrow.evaluate((node) => getComputedStyle(node).transform)).toBe("none")
          }
          expect(await custom.evaluate((node) => getComputedStyle(node).color)).toBe(
            theme === "dark" ? "rgb(255, 255, 255)" : "rgb(0, 0, 0)",
          )
        }
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
      })
    }
  }
})
