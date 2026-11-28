import { expect, test } from "@playwright/test"

const story = "/iframe.html?id=controls-progressindicator-regressions--cases&viewMode=story"

test.describe("ProgressIndicator regressions", { tag: "@browser-matrix" }, () => {
  for (const theme of ["light", "dark"] as const) {
    for (const mode of ["normal", "os-increased", "app-increased", "forced-colors"] as const) {
      test(`expanded labels reflow: ${theme}, ${mode}`, async ({ page }) => {
        await page.setViewportSize({ width: 320, height: 900 })
        await page.emulateMedia({
          colorScheme: theme,
          contrast: mode === "os-increased" ? "more" : "no-preference",
          forcedColors: mode === "forced-colors" ? "active" : "none",
        })
        await page.goto(`${story}&globals=labTheme:${theme};labContrast:${mode === "app-increased" ? "on" : "auto"}`)
        const host = page.getByTestId("reflow-host")
        await expect(host).toBeVisible()
        if (mode === "app-increased") await expect(page.locator('[data-glass-contrast="on"]').first()).toBeAttached()
        for (const direction of ["ltr", "rtl"]) {
          await host.evaluate((el, dir) => {
            el.setAttribute("dir", dir)
          }, direction)
          for (const rootFontSize of ["16px", "32px"]) {
            await page.evaluate((size) => {
              document.documentElement.style.fontSize = size
            }, rootFontSize)
            for (const name of ["Expanded", "Break word", "Rich label"]) {
              const bar = page.getByRole("progressbar", { name, exact: true })
              const dimensions = await bar.evaluate((el) => {
                if (!el.parentElement) throw new Error("Progress root detached during measurement")
                return {
                  width: el.getBoundingClientRect().width,
                  parent: el.parentElement.getBoundingClientRect().width,
                  scroll: el.scrollWidth,
                  client: el.clientWidth,
                }
              })
              expect(dimensions.width).toBeLessThanOrEqual(dimensions.parent + 1)
              expect(dimensions.scroll).toBeLessThanOrEqual(dimensions.client + 1)
            }
          }
        }
        await expect(
          page.getByRole("progressbar", { name: "No wrap", exact: true }).locator(".lq-progress-label"),
        ).toHaveCSS("white-space", "nowrap")
      })
    }
  }

  test("linear unknown duration moves, reverses in RTL, and transitions without replacing the root", async ({
    page,
  }) => {
    await page.goto(story)
    const bar = page.getByRole("progressbar", { name: "Dynamic linear", exact: true })
    const node = await bar.elementHandle()
    if (!node) throw new Error("Progress root is missing")
    for (const name of ["Dynamic linear", "RTL linear"]) {
      const fill = page.getByRole("progressbar", { name, exact: true }).locator(".lq-progress-fill")
      await expect(fill).toHaveCSS("animation-iteration-count", "infinite")
      const movement = await fill.evaluate(async (el) => {
        const animation = el.getAnimations()[0]
        if (!animation) throw new Error("Indeterminate fill has no animation")
        animation.pause()
        animation.currentTime = 250
        const before = el.getBoundingClientRect().x
        animation.currentTime = 500
        return el.getBoundingClientRect().x - before
      })
      if (name === "RTL linear") expect(movement).toBeLessThan(0)
      else expect(movement).toBeGreaterThan(0)
    }
    await page.getByRole("button", { name: "60 percent", exact: true }).click()
    await expect(bar).toHaveAttribute("aria-valuenow", "60")
    await expect(bar.locator(".lq-progress-fill")).toHaveCSS("animation-name", "none")
    expect(await node.evaluate((el) => el.isConnected)).toBe(true)
    await page.getByRole("button", { name: "Nonfinite", exact: true }).click()
    await expect(bar).not.toHaveAttribute("aria-valuenow")
    await expect(bar.locator(".lq-progress-fill")).toHaveCSS("animation-iteration-count", "infinite")
  })

  test("reduced motion keeps a centered unknown-duration segment and neutral circular tints", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.goto(story)
    const bar = page.getByRole("progressbar", { name: "Dynamic linear", exact: true })
    const fill = bar.locator(".lq-progress-fill")
    await expect(fill).toHaveCSS("animation-name", "none")
    await expect(
      page.getByRole("progressbar", { name: "RTL linear", exact: true }).locator(".lq-progress-fill"),
    ).toHaveCSS("animation-name", "none")
    const geometry = await fill.evaluate((el) => {
      if (!el.parentElement) throw new Error("Progress fill detached during measurement")
      const f = el.getBoundingClientRect(),
        t = el.parentElement.getBoundingClientRect()
      return { fraction: f.width / t.width, midpoint: (f.x + f.width / 2 - t.x) / t.width }
    })
    expect(geometry.fraction).toBeCloseTo(0.25, 2)
    expect(geometry.midpoint).toBeCloseTo(0.5, 2)
    const red = page.getByRole("progressbar", { name: "Neutral red spinner", exact: true }).locator("svg")
    const blue = page.getByRole("progressbar", { name: "Neutral blue spinner", exact: true }).locator("svg")
    expect(await red.evaluate((el) => getComputedStyle(el).color)).toBe(
      await blue.evaluate((el) => getComputedStyle(el).color),
    )
    const slider = page.getByRole("slider", { name: "Slider peer", exact: true })
    await slider.focus()
    const before = Number(await slider.getAttribute("aria-valuenow"))
    const sliderFill = slider.locator(".lq-slider-fill")
    const fillBefore = await sliderFill.evaluate((el) => el.getBoundingClientRect().width)
    expect(await sliderFill.evaluate((el) => (el as HTMLElement).style.getPropertyValue("--lq-sb-fill-w"))).toBe("")
    await page.keyboard.press("ArrowRight")
    await expect.poll(async () => Number(await slider.getAttribute("aria-valuenow"))).toBeGreaterThan(before)
    await expect
      .poll(async () => sliderFill.evaluate((el) => el.getBoundingClientRect().width))
      .toBeGreaterThan(fillBefore)
  })
})
