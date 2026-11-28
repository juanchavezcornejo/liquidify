import { expect, type Locator, type Page, test } from "@playwright/test"

const activation = "/iframe.html?id=internal-toggle-regressions--activation&viewMode=story"
const reflow = "/iframe.html?id=internal-toggle-regressions--reflow&viewMode=story"

async function thumbPosition(control: Locator) {
  return control.evaluate((element) => {
    const thumb = element.querySelector(".lq-toggle-thumb")
    if (!thumb) throw new Error("Missing Toggle thumb")
    return thumb.getBoundingClientRect().x - element.getBoundingClientRect().x
  })
}

async function drag(
  page: Page,
  control: Locator,
  from: number,
  to: number,
  button: "left" | "right" | "middle" = "left",
) {
  const rect = await control.boundingBox()
  if (!rect) throw new Error("Missing Toggle geometry")
  await page.mouse.move(rect.x + rect.width * from, rect.y + rect.height / 2)
  await page.mouse.down({ button })
  await page.mouse.move(rect.x + rect.width * to, rect.y + rect.height / 2, { steps: 8 })
  await page.mouse.up({ button })
}

test.describe("Toggle regressions", { tag: "@browser-matrix" }, () => {
  for (const name of ["Rejected off", "Rejected on"] as const) {
    test(`${name} restores its resting thumb after click and drag`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" })
      await page.goto(activation)
      const control = page.getByRole("switch", { name, exact: true })
      const initial = await thumbPosition(control)
      await control.click()
      // Inspect after the delayed move as well as the immediate resolved state.
      await page.waitForTimeout(200)
      expect(await thumbPosition(control)).toBeCloseTo(initial, 1)
      await drag(page, control, name === "Rejected on" ? 0.9 : 0.1, name === "Rejected on" ? 0.1 : 0.9)
      await expect.poll(() => thumbPosition(control)).toBeCloseTo(initial, 1)
      await expect(control).toHaveAttribute("aria-checked", String(name === "Rejected on"))
    })
  }

  test("acceptance and external updates remain authoritative during delayed movement", async ({ page }) => {
    await page.goto(activation)
    const accepted = page.getByRole("switch", { name: "Accepted", exact: true })
    const before = await thumbPosition(accepted)
    await accepted.click()
    await expect(accepted).toHaveAttribute("aria-checked", "true")
    await expect.poll(() => thumbPosition(accepted)).toBeGreaterThan(before + 10)
    const external = page.getByRole("switch", { name: "External during delay", exact: true })
    const initial = await thumbPosition(external)
    await external.click()
    await page.waitForTimeout(900)
    await expect(external).toHaveAttribute("aria-checked", "false")
    expect(await thumbPosition(external)).toBeCloseTo(initial, 1)
  })

  for (const [name, role, event] of [
    ["Checkbox", "checkbox", "checkbox:true"],
    ["Button", "switch", "button:true"],
    ["Mixed false", "checkbox", "mixed-false:true"],
    ["Mixed true", "checkbox", "mixed-true:true"],
  ] as const) {
    test(`${name} preserves native moved-click activation`, async ({ page }) => {
      await page.goto(activation)
      await drag(page, page.getByRole(role, { name, exact: true }), 0.9, 0.1)
      await expect(page.getByTestId("events")).toHaveText(event)
    })
  }

  for (const [name, role] of [
    ["Cancelled checkbox", "checkbox"],
    ["Cancelled button", "switch"],
  ] as const) {
    test(`${name} cancels moved activation`, async ({ page }) => {
      await page.goto(activation)
      const control = page.getByRole(role, { name, exact: true })
      await drag(page, control, 0.1, 0.9)
      await expect(page.getByTestId("events")).toBeEmpty()
      await expect(control).toHaveAttribute("aria-checked", "false")
    })
  }

  for (const button of ["right", "middle"] as const) {
    test(`${button} mouse drag does not activate a switch`, async ({ page }) => {
      await page.goto(activation)
      const control = page.getByRole("switch", { name: "Uncontrolled", exact: true })
      await drag(page, control, 0.1, 0.9, button)
      await expect(page.getByTestId("events")).toBeEmpty()
      await expect(control).toHaveAttribute("aria-checked", "false")
    })
  }

  for (const theme of ["light", "dark"] as const) {
    for (const mode of ["normal", "os-increased", "app-increased", "forced-colors"] as const) {
      test(`checkbox reflow and text resize: ${theme} ${mode}`, async ({ page }, info) => {
        await page.setViewportSize({ width: 320, height: 900 })
        await page.emulateMedia({
          colorScheme: theme,
          contrast: mode === "os-increased" ? "more" : "no-preference",
          forcedColors: mode === "forced-colors" ? "active" : "none",
        })
        await page.goto(`${reflow}&globals=labTheme:${theme};labContrast:auto`)
        await expect(page.getByRole("checkbox")).toHaveCount(13)
        if (mode === "app-increased") {
          await page.getByRole("button", { name: "Increase contrast", exact: true }).click()
          await expect(page.getByRole("checkbox").first()).toHaveAttribute("data-glass-contrast", "on")
        }
        const measurements = []
        for (const zoom of ["100%", "200%"] as const) {
          await page.evaluate((fontSize) => {
            document.documentElement.style.fontSize = fontSize
          }, zoom)
          const boxes = await page.getByRole("checkbox").evaluateAll((elements) =>
            elements.map((element) => {
              const root = element.getBoundingClientRect()
              const parent = element.parentElement
              const label = element.querySelector(".lq-toggle-checkbox-label")
              const box = element.querySelector(".lq-toggle-checkbox-box")
              if (!parent || !label || !box) throw new Error("Missing checkbox layout regions")
              const host = parent.getBoundingClientRect()
              const style = getComputedStyle(element)
              return {
                name: element.getAttribute("aria-label"),
                width: root.width,
                host: host.width,
                scroll: element.scrollWidth,
                client: element.clientWidth,
                labelFont: getComputedStyle(label).fontSize,
                box: box.getBoundingClientRect().width,
                color: style.color,
                background: style.backgroundColor,
                border: style.borderColor,
                outline: style.outline,
                direction: style.direction,
              }
            }),
          )
          measurements.push({ zoom, boxes })
          for (const box of boxes) {
            expect.soft(box.width, `${zoom} ${box.name} width`).toBeLessThanOrEqual(box.host + 1)
            expect.soft(box.scroll, `${zoom} ${box.name} contents`).toBeLessThanOrEqual(box.client + 1)
            expect.soft(box.box).toBeGreaterThan(0)
          }
        }
        const media = await page.evaluate(() => ({
          dark: matchMedia("(prefers-color-scheme: dark)").matches,
          contrast: matchMedia("(prefers-contrast: more)").matches,
          forced: matchMedia("(forced-colors: active)").matches,
        }))
        expect(media).toEqual({
          dark: theme === "dark",
          contrast: mode === "os-increased",
          forced: mode === "forced-colors",
        })
        const normal = measurements[0]?.boxes[0]
        const enlarged = measurements[1]?.boxes[0]
        if (!normal || !enlarged) throw new Error("Missing text-resize measurements")
        expect(Number.parseFloat(enlarged.labelFont)).toBeCloseTo(Number.parseFloat(normal.labelFont) * 2, 1)
        await info.attach("reflow-measurements", {
          body: JSON.stringify({ theme, mode, media, measurements }, null, 2),
          contentType: "application/json",
        })
      })
    }
  }
})
