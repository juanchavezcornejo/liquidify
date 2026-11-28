import { expect, type Locator, type Page, test } from "@playwright/test"

const box = async (locator: Locator) => {
  const value = await locator.boundingBox()
  if (!value) throw new Error("Expected a rendered tab rectangle")
  return value
}
const STORY = "/iframe.html?id=controls-tabs-regressions--all&viewMode=story"
const group = (page: Page, name: string) => page.getByRole("tablist", { name, exact: true })
const aligned = async (bar: Locator) => {
  await expect
    .poll(
      async () =>
        bar.evaluate((el) => {
          const active = el.querySelector<HTMLElement>('[aria-selected="true"],[aria-current="page"]')
          const chip = el.querySelector<HTMLElement>(".lq-tabs-chip")
          if (!active || !chip) return 999
          const a = active.getBoundingClientRect(),
            c = chip.getBoundingClientRect()
          return Math.max(Math.abs(a.left - c.left), Math.abs(a.width - c.width))
        }),
      { timeout: 5000 },
    )
    .toBeLessThanOrEqual(1)
}
async function dragTo(page: Page, bar: Locator, from: number, to: number) {
  const cells = bar.getByRole("tab")
  await cells.nth(from).scrollIntoViewIfNeeded()
  const a = await box(cells.nth(from)),
    b = await box(cells.nth(to))
  await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2)
  await page.mouse.down()
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 8 })
  await page.mouse.up()
}
// Mutation-Probe: restore DOM-order hit testing, stale offsets, or focus-only
// selection decoration and actual browser geometry/state checks below fail.
test.describe("Tabs audit regressions", { tag: "@browser-matrix" }, () => {
  test.beforeEach(async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.goto(STORY)
    await group(page, "Identity").waitFor()
  })
  test("same-type panels reset only when the selected item changes", async ({ page }) => {
    await page.getByRole("textbox", { name: "Draft a", exact: true }).fill("A only")
    await page.getByRole("button", { name: "Reverse items", exact: true }).click()
    await expect(page.getByRole("textbox", { name: "Draft a", exact: true })).toHaveValue("A only")
    await group(page, "Identity").getByRole("tab", { name: "B", exact: true }).click()
    await expect(page.getByRole("textbox", { name: "Draft b", exact: true })).toHaveValue("b")
  })
  for (const mode of ["accept", "reject", "delay"])
    test(`${mode} controlled parent owns drag settlement`, async ({ page }) => {
      const bar = group(page, mode)
      await dragTo(page, bar, 0, 2)
      await expect(bar.getByRole("tab").nth(mode === "reject" ? 0 : 2)).toHaveAttribute("aria-selected", "true")
      await aligned(bar)
      await expect(page.getByTestId(`${mode}-requests`)).toHaveText("b,c")
    })
  test("RTL drag and live direction change retain physical indicator alignment", async ({ page }) => {
    const bar = group(page, "Direction")
    await aligned(bar)
    await dragTo(page, bar, 0, 2)
    await expect(bar.getByRole("tab").nth(2)).toHaveAttribute("aria-selected", "true")
    await aligned(bar)
    await page.getByRole("button", { name: "Toggle direction", exact: true }).click()
    await aligned(bar)
  })
  test("selected indicator follows container resize", async ({ page }) => {
    const bar = group(page, "Resize")
    await aligned(bar)
    await page.getByRole("button", { name: "Resize host", exact: true }).click()
    await aligned(bar)
  })
  test("labelProps changes actual rendered typography without losing selected tint", async ({ page }) => {
    const label = group(page, "Typography").locator(".lq-tabs-label").first()
    await expect(label).toHaveAttribute("data-variant", "footnote")
    expect(await label.evaluate((e) => getComputedStyle(e).fontWeight)).toBe("700")
    expect(await label.evaluate((e) => getComputedStyle(e).color)).toBe(
      await label.locator("..").evaluate((e) => getComputedStyle(e).color),
    )
  })
  test("cancellation, disabled interruption and unmount release active pointer work", async ({ page }) => {
    let bar = group(page, "Interrupt")
    const press = async () => {
      await bar.getByRole("tab").first().scrollIntoViewIfNeeded()
      const a = await box(bar.getByRole("tab").first())
      const c = await box(bar.getByRole("tab").last())
      await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2)
      await page.mouse.down()
      await page.mouse.move(c.x + c.width / 2, c.y + c.height / 2, { steps: 5 })
    }
    await press()
    await bar.dispatchEvent("pointercancel", { pointerId: 1, pointerType: "mouse" })
    await page.mouse.up()
    await aligned(bar)
    await press()
    await page
      .getByRole("button", { name: "Toggle disabled", exact: true })
      .evaluate((e) => (e as HTMLButtonElement).click())
    await expect(bar).toHaveAttribute("data-state", "disabled")
    await page.mouse.up()
    await page.getByRole("button", { name: "Toggle disabled", exact: true }).click()
    await aligned(bar)
    await press()
    await page
      .getByRole("button", { name: "Toggle mount", exact: true })
      .evaluate((e) => (e as HTMLButtonElement).click())
    await expect(bar).toHaveCount(0)
    await page.mouse.up()
    await page.getByRole("button", { name: "Toggle mount", exact: true }).click()
    bar = group(page, "Interrupt")
    await expect(bar.getByRole("tab").first()).toHaveAttribute("aria-selected", "true")
    await aligned(bar)
  })

  for (const theme of ["light", "dark"] as const)
    for (const mode of ["normal", "os-increased", "app-increased", "forced-colors"] as const) {
      test(`persistent selected state: ${mode}, ${theme}`, async ({ page }, info) => {
        await page.emulateMedia({
          colorScheme: theme,
          contrast: mode === "os-increased" ? "more" : "no-preference",
          forcedColors: mode === "forced-colors" ? "active" : "none",
          reducedMotion: "reduce",
        })
        if (mode === "app-increased") await page.getByRole("button", { name: "Increase contrast", exact: true }).click()
        const bar = group(page, "Preferences")
        await bar.getByRole("tab").nth(1).click()
        await page.getByRole("button", { name: "Outside focus", exact: true }).focus()
        await aligned(bar)
        const capture = async (cell: Locator) =>
          cell.evaluate((el) => {
            const s = getComputedStyle(el),
              a = getComputedStyle(el, "::after")
            const ancestors = []
            for (let p: Element | null = el; p; p = p.parentElement) {
              const s = getComputedStyle(p)
              ancestors.push({ color: s.color, background: s.backgroundColor })
            }
            const swatch = document.createElement("span")
            swatch.style.color = "Canvas"
            el.append(swatch)
            const canvas = getComputedStyle(swatch).color
            swatch.remove()
            return {
              color: s.color,
              background: s.backgroundColor,
              outline: s.outline,
              after: {
                content: a.content,
                borderWidth: a.borderTopWidth,
                borderStyle: a.borderTopStyle,
                borderColor: a.borderTopColor,
              },
              canvas,
              ancestors,
              media: {
                forced: matchMedia("(forced-colors:active)").matches,
                contrast: matchMedia("(prefers-contrast:more)").matches,
                dark: matchMedia("(prefers-color-scheme:dark)").matches,
              },
              app: el.closest(".lq-tabs-bar")?.getAttribute("data-glass-contrast"),
              focused: el === document.activeElement,
            }
          })
        const selected = await capture(bar.getByRole("tab").nth(1))
        const nav = page.getByRole("navigation", { name: "Navigation", exact: true })
        const current = await capture(nav.getByRole("link").nth(1))
        await info.attach("computed-state.json", {
          body: JSON.stringify({ selected, current }, null, 2),
          contentType: "application/json",
        })
        expect(selected.focused).toBe(false)
        expect(selected.media).toEqual({
          forced: mode === "forced-colors",
          contrast: mode === "os-increased",
          dark: theme === "dark",
        })
        if (mode === "app-increased") expect(selected.app).toBe("on")
        if (mode === "forced-colors")
          for (const state of [selected, current]) {
            expect(state.after.content).not.toBe("none")
            expect(state.after.borderStyle).toBe("solid")
            expect(parseFloat(state.after.borderWidth)).toBeGreaterThanOrEqual(2)
            const luminance = (color: string) => {
              const channels = color.match(/[\d.]+/g)
              if (!channels || channels.length < 3) throw new Error(`Invalid color: ${color}`)
              const v = channels
                .slice(0, 3)
                .map(Number)
                .map((n) => {
                  const c = n / 255
                  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
                })
              return (v[0] ?? 0) * 0.2126 + (v[1] ?? 0) * 0.7152 + (v[2] ?? 0) * 0.0722
            }
            const a = luminance(state.after.borderColor),
              b = luminance(state.canvas)
            expect((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)).toBeGreaterThanOrEqual(3)
          }
        await info.attach("selected-state.png", { body: await bar.screenshot(), contentType: "image/png" })
      })
    }
})
