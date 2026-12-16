import { expect, type Locator, type Page, test } from "@playwright/test"

/** Compare real pixels outside the clipped glass with and without the projected ring. */
async function expectExternalRing(page: Page, row: Locator) {
  await expect(row).toBeFocused()
  await expect(row).toHaveCSS("outline-style", "none")
  const ring = page.locator(".lq-menu-focus-ring:visible")
  await expect(ring).toBeVisible()
  const bounds = await row.boundingBox()
  if (!bounds) throw new Error("Focused row is not visible")
  await expect.poll(async () => Math.abs(((await ring.boundingBox())?.y ?? Infinity) - bounds.y)).toBeLessThan(1)
  const glass = await row.evaluate((el) => {
    const which = el.closest(".lq-popup-content")?.getBoundingClientRect()
    if (!which) throw new Error("Missing glass panel")
    return which.toJSON() as { x: number; y: number; width: number; height: number }
  })
  const clip = {
    x: Math.floor(glass.x) - 6,
    y: Math.floor(glass.y) - 6,
    width: Math.ceil(glass.width) + 13,
    height: Math.ceil(glass.height) + 13,
  }
  expect(Math.abs(glass.x - bounds.x)).toBeLessThan(1)
  expect(Math.abs(glass.width - bounds.width)).toBeLessThan(1)
  await expect(ring).toHaveCSS("outline-offset", "2px")
  await expect(ring).toHaveCSS("outline-width", "2px")

  const midY = bounds.y + bounds.height / 2,
    right = glass.x + glass.width,
    bottom = glass.y + glass.height
  const points: [number, number][] = [
    [glass.x - 3, midY],
    [right + 3, midY],
  ]
  if (Math.abs(bounds.y - glass.y) < 1) points.push([bounds.x + bounds.width / 2, glass.y - 3])
  if (Math.abs(bounds.y + bounds.height - bottom) < 1) points.push([bounds.x + bounds.width / 2, bottom + 3])
  const capture = async () => (await page.screenshot({ clip, scale: "css" })).toString("base64")
  const focused = await capture()
  const suppression = await page.addStyleTag({ content: ".lq-menu-focus-ring { visibility: hidden }" })
  const withoutRing = await capture()
  await suppression.evaluate((el) => el.parentNode?.removeChild(el))

  const differences = await page.evaluate(
    async ({ focused, withoutRing, samples }) => {
      async function readCanvas(bytes: string) {
        const image = new Image()
        image.src = `data:image/png;base64,${bytes}`
        await image.decode()
        const canvas = document.createElement("canvas")
        canvas.width = image.width
        canvas.height = image.height
        const ctx = canvas.getContext("2d")
        if (!ctx) throw new Error("Missing screenshot canvas")
        ctx.drawImage(image, 0, 0)
        return ctx
      }
      const [before, after] = await Promise.all([readCanvas(focused), readCanvas(withoutRing)])
      return samples.map(({ x, y }) => {
        const a = before.getImageData(x, y, 1, 1).data,
          b = after.getImageData(x, y, 1, 1).data
        return Math.max(...a.map((channel, index) => Math.abs(channel - (b[index] ?? 0))))
      })
    },
    {
      focused,
      withoutRing,
      samples: points.map(([x, y]) => ({ x: Math.floor(x) - clip.x, y: Math.floor(y) - clip.y })),
    },
  )
  for (const difference of differences) expect(difference).toBeGreaterThan(20)
}

for (const forcedColors of ["none", "active"] as const) {
  test.describe(`External menu row focus with forced colors ${forcedColors}`, { tag: "@browser-matrix" }, () => {
    test.beforeEach(async ({ page }) => {
      await page.emulateMedia({ forcedColors, reducedMotion: "reduce" })
    })

    test("Menu preserves flush rows at both ends and through submenu navigation", async ({ page }) => {
      await page.goto("/iframe.html?id=audit-menu--focus&viewMode=story")
      const trigger = page.getByRole("button", { name: "Commands", exact: true })
      await trigger.press("ArrowDown")
      await expectExternalRing(page, page.getByRole("menuitem", { name: "Run command", exact: true }))
      await page.keyboard.press("End")
      await expectExternalRing(page, page.getByRole("menuitem", { name: "Remove trigger" }))
      const parent = page.getByRole("menuitem", { name: "Nested commands" })
      await parent.press("ArrowRight")
      await expectExternalRing(page, page.getByRole("menuitem", { name: "Run nested command" }))
      await page.keyboard.press("ArrowLeft")
      await expectExternalRing(page, parent)
      await page.keyboard.press("Escape")
      await expect(trigger).toBeFocused()
      await expect(page.locator(".lq-menu-focus-ring")).toHaveCount(0)
    })

    test("Picker paints the full outline on the selected option and both listbox edges", async ({ page }) => {
      await page.goto("/iframe.html?id=controls-picker--default&viewMode=story")
      const trigger = page.getByRole("button", { name: "Choice, Two", exact: true })
      await trigger.press("ArrowDown")
      const listbox = page.getByRole("listbox", { name: "Choice, Two", exact: true })
      const selected = listbox.getByRole("option", { name: "Two", exact: true })
      await expectExternalRing(page, selected)
      await page.keyboard.press("Home")
      await expectExternalRing(page, listbox.getByRole("option", { name: "One", exact: true }))
      await page.keyboard.press("End")
      await expectExternalRing(page, listbox.getByRole("option", { name: "Three", exact: true }))
      await expect(selected).toHaveAttribute("aria-selected", "true")
      await page.keyboard.press("Escape")
      await expect(trigger).toBeFocused()
      await expect(page.locator(".lq-menu-focus-ring")).toHaveCount(0)
    })

    test("ContextMenu follows focus and scrolling without changing row spacing", async ({ page }) => {
      await page.goto("/iframe.html?id=presentational-contextmenu--default&viewMode=story")
      const source = page.locator(".lq-context-menu-source").first()
      await source.click({ button: "right" })
      const port = page.locator(".lq-context-menu-panel .lq-popup-content-inner")
      const rows = page.getByRole("menuitem")
      await expect(rows).toHaveCount(3)
      const first = await rows.first().boundingBox(),
        second = await rows.nth(1).boundingBox()
      if (!first || !second) throw new Error("Expected two menu rows")
      expect(Math.abs(second.y - first.y - first.height)).toBeLessThan(1)
      // Follow the browser's pointer focus policy, then move focus using a real roving key.
      const pointerFocusVisible = await rows.first().evaluate((el) => el.matches(":focus-visible"))
      await expect(page.locator(".lq-menu-focus-ring:visible")).toHaveCount(pointerFocusVisible ? 1 : 0)
      await page.keyboard.press("ArrowDown")
      await expectExternalRing(page, rows.nth(1))
      await page.keyboard.press("Home")
      await expectExternalRing(page, rows.first())
      // Constrain the same scrollport as when viewport space is limited.
      await page.addStyleTag({ content: ".lq-context-menu-panel {max-block-size: 72px}" })
      await page.keyboard.press("End")
      await expectExternalRing(page, rows.last())
      await port.evaluate((el) => {
        el.scrollTop = 0
      })
      await expect(page.locator(".lq-menu-focus-ring:visible")).toHaveCount(0)
      await page.keyboard.press("Home")
      await expectExternalRing(page, rows.first())
    })
  })
}
