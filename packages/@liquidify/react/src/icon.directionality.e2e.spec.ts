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
          const next = row.getByRole("button", { name: "Next chapter", exact: true })
          await expect(next.locator("svg")).toHaveAttribute("aria-hidden", "true")
          await expect(next.locator("svg")).toHaveAttribute(
            "data-icon",
            direction === "rtl" ? "chevron-forward-rtl" : "chevron-forward",
          )
          if (direction === "rtl")
            await expect(next.locator("g")).toHaveAttribute("transform", "translate(24 0) scale(-1 1)")
          else await expect(next.locator("g")).toHaveCount(0)
          const numberedList = row.getByRole("img", { name: "Numbered list" })
          const rtl = direction === "rtl"
          await expect(numberedList).toHaveAttribute("data-icon", rtl ? "list-number-rtl" : "list-number")
          const numerals = numberedList.locator("g")
          const placement = await numerals.evaluate((group: SVGGElement) => {
            const matrix = group.transform.baseVal.consolidate()?.matrix
            return { scale: matrix?.a ?? 1, offset: matrix?.e ?? 0 }
          })
          expect(placement).toEqual({ scale: 1, offset: rtl ? 13 : 0 })

          const turn = row.getByRole("img", { name: "Backward turn" })
          await expect(turn).toHaveAttribute(
            "data-icon",
            rtl ? "arrow-uturn-backward-circle-rtl" : "arrow-uturn-backward-circle",
          )
          if (rtl) await expect(turn.locator("g")).toHaveAttribute("transform", "translate(24 0) scale(-1 1)")
          else await expect(turn.locator("g")).toHaveCount(0)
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

test.describe("Icon catalog", { tag: "@browser-matrix" }, () => {
  for (const theme of ["light", "dark"] as const) {
    test(`paints every canonical glyph at mini and regular in ${theme}`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: theme })
      await page.goto(`iframe.html?id=presentational-icon--default&globals=labTheme:${theme}`)
      await expect(page.locator('svg[data-icon="search"][data-size="mini"]')).toBeVisible()
      const results = await page.locator("svg.lq-icon[data-size]").evaluateAll((icons) =>
        icons.map((element) => {
          const svg = element as SVGSVGElement
          const { x, y, width, height } = svg.getBBox()
          const shapes = Array.from(svg.querySelectorAll("path,rect,circle,ellipse,line,polygon,polyline"))
          return {
            name: svg.dataset.icon,
            size: svg.dataset.size,
            width: svg.getBoundingClientRect().width,
            color: getComputedStyle(svg).color,
            valid: width > 0 && height >= 0 && x >= 0 && y >= 0 && x + width <= 24 && y + height <= 24,
            followsColor:
              shapes.length > 0 &&
              shapes.every((shape) => {
                const { color, fill, stroke } = getComputedStyle(shape)
                return fill === color || stroke === color
              }),
          }
        }),
      )
      const mini = new Set(results.filter((row) => row.size === "mini").map((row) => row.name))
      const regular = new Set(results.filter((row) => row.size === "regular").map((row) => row.name))
      expect(mini.size).toBe(256)
      expect(regular).toEqual(mini)
      const problems = results.filter(
        ({ width, size, valid, followsColor, color }) =>
          width !== (size === "mini" ? 12 : 20) ||
          !valid ||
          !followsColor ||
          color !== (theme === "dark" ? "rgb(255, 255, 255)" : "rgb(0, 0, 0)"),
      )
      expect(problems).toEqual([])
      const shareGap = await page.locator('svg[data-icon="share"][data-size="mini"]').evaluate((svg) => {
        const paths = [...svg.querySelectorAll("path")]
        const [rim, arrow] = paths.map((path) => {
          const length = path.getTotalLength()
          return Array.from({ length: 201 }, (_, index) => path.getPointAtLength((length * index) / 200))
        })
        if (!rim || !arrow || paths.length !== 2) throw new Error("Expected separate Share rim and arrow paths")
        let centerlineGap = Number.POSITIVE_INFINITY
        for (const a of rim) {
          for (const b of arrow) centerlineGap = Math.min(centerlineGap, Math.hypot(a.x - b.x, a.y - b.y))
        }
        const strokeRadii = paths.reduce(
          (sum, path) => sum + Number.parseFloat(getComputedStyle(path).strokeWidth) / 2,
          0,
        )
        return (centerlineGap - strokeRadii) * (svg.getBoundingClientRect().width / 24)
      })
      expect(shareGap).toBeGreaterThan(1)
    })
  }
})
