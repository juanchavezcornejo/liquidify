import { expect, test } from "@playwright/test"

const story = "/iframe.html?id=internal-slider-regressions--values&viewMode=story"

async function position(slider: import("@playwright/test").Locator) {
  return slider.evaluate((el) => {
    const track = el.querySelector(".lq-slider-track")
    const fill = el.querySelector(".lq-slider-fill")
    if (track === null || fill === null) throw new Error("Slider geometry missing")
    return fill.getBoundingClientRect().width / track.getBoundingClientRect().width
  })
}
test.describe("Slider regressions", { tag: "@browser-matrix" }, () => {
  test("controlled requests settle correctly for pointer and keyboard", async ({ page }) => {
    await page.goto(story)
    const rejected = page.getByRole("slider", { name: "Rejected", exact: true })
    const rect = await rejected.boundingBox()
    if (!rect) throw Error("Missing Slider bounds")
    await page.mouse.click(rect.x + rect.width * 0.8, rect.y + rect.height / 2)
    await expect(rejected).toHaveAttribute("aria-valuenow", "25")
    await expect.poll(() => position(rejected)).toBeCloseTo(0.25, 2)
    await rejected.focus()
    await page.keyboard.press("End")
    await expect.poll(() => position(rejected)).toBeCloseTo(0.25, 2)
    const accepted = page.getByRole("slider", { name: "Accepted", exact: true })
    await accepted.focus()
    await page.keyboard.press("ArrowRight")
    await expect(accepted).toHaveAttribute("aria-valuenow", "30")
    await expect.poll(() => position(accepted)).toBeCloseTo(0.3, 2)
  })
  test("resize retains plain, bounds and RTL fractions and page keys move", async ({ page }) => {
    await page.goto(story)
    await page.getByRole("button", { name: "Resize", exact: true }).click()
    for (const [name, fraction] of [
      ["Accepted", 0.25],
      ["Bounds", 0.5],
      ["RTL", 0.25],
    ] as const) {
      const slider = page.getByRole("slider", { name, exact: true })
      await expect.poll(() => position(slider)).toBeCloseTo(fraction, 2)
    }
    const coarse = page.getByRole("slider", { name: "Coarse", exact: true })
    await coarse.focus()
    await page.keyboard.press("PageUp")
    await expect(coarse).toHaveAttribute("aria-valuenow", "75")
    await page.keyboard.press("PageDown")
    await expect(coarse).toHaveAttribute("aria-valuenow", "25")
  })
  for (const theme of ["light", "dark"] as const)
    for (const mode of ["normal", "os-increased", "app-increased", "forced-colors"] as const) {
      test(`contrast tokens and visibility: ${theme} ${mode}`, async ({ page }) => {
        await page.emulateMedia({
          colorScheme: theme,
          contrast: mode === "os-increased" ? "more" : "no-preference",
          forcedColors: mode === "forced-colors" ? "active" : "none",
        })
        await page.goto(`${story}&globals=labTheme:${theme};labContrast:auto`)
        if (mode === "app-increased") await page.getByRole("button", { name: "Increase contrast", exact: true }).click()
        const slider = page.getByRole("slider", { name: "Contrast", exact: true })
        await expect(slider).toBeVisible()
        if (mode === "app-increased") {
          await expect(slider).toHaveAttribute("data-lq-contrast", "on")
          await expect(page.getByRole("slider", { name: "Nested normal", exact: true })).toHaveAttribute(
            "data-lq-contrast",
            "off",
          )
          const custom = page.getByRole("slider", { name: "Custom contrast", exact: true }).locator(".lq-slider-rail")
          await expect(custom).toHaveCSS(
            "background-color",
            theme === "light" ? "rgb(45, 65, 85)" : "rgb(185, 205, 225)",
          )
        }
        if (mode === "os-increased" || mode === "app-increased") {
          const colors = await slider.evaluate((el) => {
            const rail = el.querySelector(".lq-slider-rail")
            if (rail === null) throw new Error("Slider rail missing")
            const probe = document.createElement("span")
            probe.style.backgroundColor =
              "light-dark(var(--lq-color-system-gray-3-ic-light),var(--lq-color-system-gray-3-ic-dark))"
            el.append(probe)
            const expected = getComputedStyle(probe).backgroundColor
            probe.remove()
            return { expected, actual: getComputedStyle(rail).backgroundColor }
          })
          expect(colors.actual).toBe(colors.expected)
        }
        if (mode === "forced-colors") {
          const colors = await slider.evaluate((el) => {
            const railNode = el.querySelector(".lq-slider-rail")
            const thumbNode = el.querySelector(".lq-slider-thumb")
            if (railNode === null || thumbNode === null) throw new Error("Slider geometry missing")
            const rail = getComputedStyle(railNode)
            const thumb = getComputedStyle(thumbNode)
            const canvas = document.createElement("span")
            canvas.style.backgroundColor = "Canvas"
            el.append(canvas)
            const background = getComputedStyle(canvas).backgroundColor
            canvas.remove()
            return {
              rail: rail.backgroundColor,
              background,
              thumbOutline: thumb.outlineColor,
              thumbStyle: thumb.outlineStyle,
            }
          })
          expect(colors.rail).not.toBe(colors.background)
          expect(colors.thumbOutline).not.toBe(colors.background)
          expect(colors.thumbStyle).toBe("solid")
        }
        await slider.focus()
        await page.keyboard.press("ArrowRight")
        await expect(slider).toHaveAttribute("aria-valuenow", "0.51")
      })
    }
})

test("Slider form example saves keyboard edits and resets parent-owned state", { tag: "@browser-matrix" }, async ({
  page,
}) => {
  await page.goto("/iframe.html?id=controls-slider--form-example&viewMode=story")
  const slider = page.getByRole("slider", { name: "Brightness", exact: true })
  await slider.focus()
  await page.keyboard.press("ArrowRight")
  await expect(slider).toHaveAttribute("aria-valuenow", "55")
  await page.getByRole("button", { name: "Save", exact: true }).click()
  await expect(page.getByRole("status")).toHaveText("Saved brightness: 55%")
  await page.getByRole("button", { name: "Reset", exact: true }).click()
  await expect(slider).toHaveAttribute("aria-valuenow", "50")
  await page.getByRole("button", { name: "Save", exact: true }).click()
  await expect(page.getByRole("status")).toHaveText("Saved brightness: 50%")
})
