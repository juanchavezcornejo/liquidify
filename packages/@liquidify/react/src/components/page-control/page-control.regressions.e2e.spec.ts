// Mutation-Probe: restore overlapping coarse-pointer ::after targets: the exact
// center-tap assertion selects the neighboring page and emits two requests.
import { expect, type Locator, test } from "@playwright/test"

async function bounds(locator: Locator) {
  const box = await locator.boundingBox()
  if (!box) throw new Error("Expected a rendered indicator")
  return box
}

const STORY = "/iframe.html?id=internal-pagecontrol-regressions--default&viewMode=story"

test.describe("PageControl audit repairs", { tag: "@browser-matrix" }, () => {
  test.beforeEach(async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.goto(STORY)
  })

  test("RTL arrows retain physical meaning and local overrides", async ({ page }) => {
    for (const name of ["RTL pages", "LTR override"]) {
      const group = page.getByRole("tablist", { name, exact: true })
      const current = group.getByRole("tab", { selected: true })
      await current.focus()
      const before = await bounds(current)
      await page.keyboard.press("ArrowRight")
      const next = group.getByRole("tab", { selected: true })
      await expect(next).toBeFocused()
      expect((await bounds(next)).x).toBeGreaterThan(before.x)
      await page.keyboard.press("ArrowLeft")
      await expect(group.getByRole("tab", { name: "Page 2 of 4", exact: true })).toBeFocused()
    }
  })

  test("windows a collection without overflow and keeps focus at real boundaries", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 900 })
    const group = page.getByRole("tablist", { name: "Windowed pages", exact: true })
    await expect(group.getByRole("tab", { name: "Page 20 of 40", exact: true })).toHaveAttribute(
      "aria-selected",
      "true",
    )
    expect(await group.getByRole("tab").count()).toBeLessThanOrEqual(7)
    await group.getByRole("tab", { selected: true }).focus()
    await page.keyboard.press("End")
    await expect(group.getByRole("tab", { name: "Page 40 of 40", exact: true })).toBeFocused()
    await page.keyboard.press("ArrowRight")
    await expect(group.getByRole("tab", { name: "Page 1 of 40", exact: true })).toBeFocused()
    await page.keyboard.press("End")
    await page.keyboard.press("Home")
    await expect(group.getByRole("tab", { name: "Page 1 of 40", exact: true })).toBeFocused()
    const layout = await group.evaluate((el) => ({
      width: el.getBoundingClientRect().width,
      parent: el.parentElement?.clientWidth ?? 0,
      document: document.documentElement.scrollWidth,
      viewport: innerWidth,
    }))
    expect(layout.width).toBeLessThanOrEqual(layout.parent)
    expect(layout.document).toBeLessThanOrEqual(layout.viewport)
    await page.getByTestId("window-container").evaluate((el) => {
      el.style.inlineSize = "80px"
    })
    await expect.poll(() => group.getByRole("tab").count()).toBeLessThan(7)
    await expect(group.getByRole("tab", { selected: true })).toBeFocused()
    await page.getByTestId("window-container").evaluate((el) => {
      el.style.inlineSize = "256px"
    })
    await expect.poll(() => group.getByRole("tab").count()).toBe(7)
    await page
      .getByRole("button", { name: "Change count", exact: true })
      .evaluate((el) => (el as HTMLButtonElement).click())
    await expect(group.getByRole("tab")).toHaveCount(2)
    await expect(group.getByRole("tab", { selected: true })).toBeFocused()
  })

  test("rejects controlled requests without shifting the window or stealing outside focus", async ({ page }) => {
    const group = page.getByRole("tablist", { name: "Windowed pages", exact: true })
    await page.getByRole("button", { name: "Toggle acceptance", exact: true }).click()
    await group.getByRole("tab", { selected: true }).focus()
    await page.keyboard.press("End")
    await expect(group.getByRole("tab", { name: "Page 20 of 40", exact: true })).toBeFocused()
    await expect(page.getByTestId("requested-pages")).toHaveText("[39]")
    await page.getByRole("button", { name: "Outside focus", exact: true }).focus()
    await page
      .getByRole("button", { name: "Last page", exact: true })
      .evaluate((el) => (el as HTMLButtonElement).click())
    await expect(group.getByRole("tab", { name: "Page 40 of 40", exact: true })).toHaveAttribute(
      "aria-selected",
      "true",
    )
    await expect(page.getByRole("button", { name: "Outside focus", exact: true })).toBeFocused()
  })

  test("localizes original page numbers and keeps custom-token layout bounded", async ({ page }) => {
    await expect(page.getByRole("tab", { name: "الصفحة ٢٠ من ٤٠", exact: true })).toHaveAttribute(
      "aria-selected",
      "true",
    )
    const group = page.getByRole("tablist", { name: "Customized pages", exact: true })
    await expect(group.getByRole("tab")).toHaveCount(7)
    const indicator = group.getByRole("tab", { selected: true }).locator(".lq-page-control-indicator")
    await expect(indicator).toHaveCSS("width", "24px")
  })

  for (const theme of ["light", "dark"] as const) {
    for (const mode of ["normal", "os", "app", "forced"] as const) {
      test(`indicator presentation: ${mode} ${theme}`, async ({ page }) => {
        await page.emulateMedia({
          colorScheme: theme,
          contrast: mode === "os" ? "more" : "no-preference",
          forcedColors: mode === "forced" ? "active" : "none",
        })
        await page.goto(`${STORY}&globals=labTheme:${theme};labContrast:${mode === "app" ? "on" : "auto"}`)
        if (mode === "app") await expect(page.locator('[data-glass-contrast="on"]').first()).toBeAttached()
        const group = page.getByRole("tablist", { name: "Touch continuous", exact: true })
        const active = group.getByRole("tab", { selected: true })
        const inactive = group.getByRole("tab").nth(1)
        await active.focus()
        const colors = await group.evaluate((el) => {
          const selected = el.querySelector('[aria-selected="true"] .lq-page-control-indicator')
          const inactive = el.querySelector('[aria-selected="false"] .lq-page-control-indicator')
          if (!selected || !inactive) throw new Error("Missing rendered indicators")
          const a = getComputedStyle(selected),
            b = getComputedStyle(inactive)
          const reference = document.createElement("span")
          reference.style.color = "CanvasText"
          el.append(reference)
          const systemText = getComputedStyle(reference).color
          reference.remove()
          return {
            active: a.backgroundColor,
            inactive: b.backgroundColor,
            stroke: b.borderTopColor,
            strokeStyle: b.borderTopStyle,
            selectedStroke: a.borderTopWidth,
            systemText,
          }
        })
        if (mode === "forced") {
          expect(colors.strokeStyle).toBe("solid")
          expect(colors.stroke).toBe(colors.systemText)
          expect(parseFloat(colors.selectedStroke)).toBeGreaterThan(2)
          await expect(active).not.toHaveCSS("outline-style", "none")
        } else {
          expect(colors.active).not.toBe(colors.inactive)
          if (mode === "os") expect(colors.inactive).toContain("0.6")
        }
        await inactive.click()
        await expect(inactive).toHaveAttribute("aria-selected", "true")
      })
    }
  }
})

test("touch centers select exactly the intended page in every supported mode", { tag: "@browser-matrix" }, async ({
  browser,
}) => {
  const context = await browser.newContext({ hasTouch: true, viewport: { width: 320, height: 900 } })
  const page = await context.newPage()
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto(STORY)
  for (const [name, events] of [
    ["Touch continuous", "continuous-events"],
    ["Touch discrete", "discrete-events"],
    ["Touch large", "large-events"],
  ] as const) {
    const group = page.getByRole("tablist", { name, exact: true })
    for (let index = 0; index < 4; index++) {
      const dot = group.getByRole("tab", { name: `Page ${index + 1} of 4`, exact: true })
      await dot.scrollIntoViewIfNeeded()
      const box = await bounds(dot)
      expect(box.width).toBeGreaterThanOrEqual(44)
      expect(box.height).toBeGreaterThanOrEqual(44)
      await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2)
      await expect(dot).toHaveAttribute("aria-selected", "true")
      await expect(page.getByTestId(events)).toHaveText(JSON.stringify(Array.from({ length: index }, (_, i) => i + 1)))
    }
  }
  await context.close()
})
