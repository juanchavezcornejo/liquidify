import { expect, test } from "@playwright/test"

const modes = ["normal", "os-increased", "app-increased", "forced-colors"] as const

for (const mode of modes) {
  for (const theme of ["light", "dark"] as const) {
    test(`expanded labels reflow in ${mode}/${theme}`, { tag: "@browser-matrix" }, async ({ page }, testInfo) => {
      await page.emulateMedia({
        colorScheme: theme,
        contrast: mode === "os-increased" ? "more" : "no-preference",
        forcedColors: mode === "forced-colors" ? "active" : "none",
      })
      await page.setViewportSize({ width: 320, height: 900 })
      await page.goto(
        `/iframe.html?id=controls-stepper--expanded-labels&viewMode=story&globals=labTheme:${theme};labContrast:${mode === "app-increased" ? "on" : "auto"}`,
      )
      const roots = page.locator(".lq-stepper")
      await expect(roots).toHaveCount(4)
      if (mode === "app-increased")
        await expect(roots.first().locator(".lq-stepper-capsule")).toHaveAttribute("data-glass-contrast", "on")
      const media = await page.evaluate(() => ({
        contrast: matchMedia("(prefers-contrast: more)").matches,
        forced: matchMedia("(forced-colors: active)").matches,
      }))
      expect(media).toEqual({ contrast: mode === "os-increased", forced: mode === "forced-colors" })
      const measurements = []
      for (const width of [320, 1280]) {
        await page.setViewportSize({ width, height: 900 })
        for (const direction of ["ltr", "rtl"]) {
          await roots.evaluateAll((elements, dir) => {
            for (const element of elements) element.setAttribute("dir", dir)
          }, direction)
          for (const enlarged of [false, true]) {
            await roots.evaluateAll((elements, enlarge) => {
              for (const root of elements) {
                const label = root.firstElementChild as HTMLElement
                if (!label || label.classList.contains("lq-stepper-capsule")) continue
                label.style.removeProperty("font-size")
                if (enlarge) label.style.fontSize = `${Number.parseFloat(getComputedStyle(label).fontSize) * 2}px`
              }
            }, enlarged)
            expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
            const geometry = await roots.evaluateAll((elements) =>
              elements.map((root) => {
                const capsule = root.querySelector(".lq-stepper-capsule") as HTMLElement
                const box = capsule.getBoundingClientRect()
                const style = getComputedStyle(capsule)
                return {
                  left: box.left,
                  right: box.right,
                  width: box.width,
                  color: style.color,
                  background: style.backgroundColor,
                  border: style.borderColor,
                  outline: style.outline,
                }
              }),
            )
            for (const box of geometry) {
              expect(box.left).toBeGreaterThanOrEqual(0)
              expect(box.right).toBeLessThanOrEqual(width)
              expect(box.width).toBeGreaterThanOrEqual(88)
            }
            measurements.push({ width, direction, enlarged, geometry })
          }
        }
      }
      await testInfo.attach("computed-reflow.json", {
        body: JSON.stringify({ media, measurements }, null, 2),
        contentType: "application/json",
      })
    })
  }
}

test("translated action names retain value and callback keyboard activation", { tag: "@browser-matrix" }, async ({
  page,
}) => {
  await page.goto("/iframe.html?id=controls-stepper--localized-labels&viewMode=story")
  const numeric = page.getByRole("spinbutton", { name: "Quantité", exact: true })
  await numeric.getByRole("button", { name: "Augmenter", exact: true }).click()
  await expect(numeric).toHaveAttribute("aria-valuenow", "4")
  await expect(
    page
      .getByRole("spinbutton", { name: "عدد النسخ", exact: true })
      .getByRole("button", { name: "زيادة", exact: true }),
  ).toBeVisible()
  const group = page.getByRole("group", { name: "Actions", exact: true })
  await group.getByRole("button", { name: "Diminuer", exact: true }).focus()
  await page.keyboard.press("Enter")
  await expect(group).toContainText("Actions: 2")
  await page.keyboard.press("Tab")
  await expect(group.getByRole("button", { name: "Augmenter", exact: true })).toBeFocused()
  await page.keyboard.press("Space")
  await expect(group).toContainText("Actions: 3")
})

test("coarse pointer segments retain their touch target", { tag: "@browser-matrix" }, async ({ browser }) => {
  const context = await browser.newContext({ hasTouch: true, viewport: { width: 375, height: 812 } })
  try {
    const page = await context.newPage()
    await page.goto(
      `${test.info().project.use.baseURL}/iframe.html?id=controls-stepper--expanded-labels&viewMode=story`,
    )
    const root = page.getByRole("spinbutton", { name: "Spanish quantity", exact: true })
    const increment = root.getByRole("button", { name: "Spanish quantity, Increment" })
    const bounds = await increment.boundingBox()
    expect(bounds?.width).toBeGreaterThanOrEqual(44)
    expect(bounds?.height).toBeGreaterThanOrEqual(44)
    await increment.tap()
    await expect(root).toHaveAttribute("aria-valuenow", "4")
  } finally {
    await context.close()
  }
})
