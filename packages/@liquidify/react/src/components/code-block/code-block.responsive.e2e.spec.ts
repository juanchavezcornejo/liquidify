import { expect, type Locator, test } from "@playwright/test"

const source = `\tconst value = "שלום مرحبا";\r\n${"long_source_".repeat(80)}\n`
const story = "/iframe.html?id=composed-codeblock--responsive&viewMode=story"

async function geometry(block: Locator, stacked: boolean) {
  const boxes = await block.evaluate((element) => {
    const pre = element.querySelector("pre")
    const copy = element.querySelector(".lq-code-block-copy")
    const button = copy?.querySelector("button")
    const text = button?.querySelector(".lq-pressable-content")
    if (!pre || !copy || !button || !text) throw new Error("CodeBlock source or copy content is missing")
    const p = pre.getBoundingClientRect(),
      c = copy.getBoundingClientRect()
    const b = button.getBoundingClientRect(),
      frame = element.getBoundingClientRect()
    const style = getComputedStyle(pre)
    return {
      sourceWidth:
        pre.clientWidth - Number.parseFloat(style.paddingInlineStart) - Number.parseFloat(style.paddingInlineEnd),
      preWidth: p.width,
      frameWidth: frame.width,
      stacked: c.top >= p.bottom - 1,
      contained: b.left >= frame.left - 1 && b.right <= frame.right + 1,
      labelFits: text.scrollWidth <= text.clientWidth + 1,
    }
  })
  expect(boxes.sourceWidth).toBeGreaterThan(0)
  expect(boxes.stacked).toBe(stacked)
  expect(boxes.contained).toBe(true)
  expect(boxes.labelFits).toBe(true)
  if (stacked) expect(boxes.preWidth).toBeCloseTo(boxes.frameWidth, 0)
}

test("CodeBlock responsive labels and feedback @browser-matrix", async ({ page }) => {
  test.setTimeout(240_000)
  await page.setViewportSize({ width: 1360, height: 1000 })
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: {
        writeText: async (text: string) => {
          document.documentElement.dataset.copiedCode = text
          if (document.documentElement.dataset.copyReject === "true") throw new Error("denied")
        },
      },
    })
  })
  for (const theme of ["light", "dark"] as const) {
    for (const mode of ["normal", "os-increased", "app-increased", "forced-colors"]) {
      await page.emulateMedia({
        colorScheme: theme,
        contrast: mode === "os-increased" ? "more" : "no-preference",
        forcedColors: mode === "forced-colors" ? "active" : "none",
        reducedMotion: "reduce",
      })
      await page.goto(`${story}&globals=labTheme:${theme};labContrast:${mode === "app-increased" ? "on" : "auto"}`)
      const fixture = page.locator("[data-code-block-responsive-fixture]")
      const block = fixture.locator(".lq-code-block").first()
      if (mode === "app-increased") await expect(block.locator('[data-glass-contrast="on"]').first()).toBeAttached()
      for (const direction of ["ltr", "rtl"]) {
        await fixture.evaluate((element, value) => element.setAttribute("dir", value), direction)
        for (const width of [320, 390, 640, 1280]) {
          await fixture.evaluate((element, value) => {
            element.style.inlineSize = `${value}px`
            element.style.maxInlineSize = "none"
          }, width)
          await geometry(block, width < 1280)
          await expect(block.locator("pre")).toHaveCSS("white-space", "pre")
          expect(await block.locator("pre").textContent()).toBe(source)
          const noCopy = fixture.locator(".lq-code-block").nth(1)
          await expect(noCopy.getByRole("button")).toHaveCount(0)
          expect(await noCopy.locator("pre").evaluate((el) => el.clientWidth)).toBeGreaterThan(width - 2)
        }
      }
      await fixture.evaluate((element) => {
        element.style.inlineSize = "320px"
      })
      const button = block.locator(".lq-code-block-copy button")
      await button.focus()
      await page.keyboard.press("Enter")
      await expect(block.getByRole("status")).toHaveText("El fragmento de código se ha copiado al portapapeles")
      await expect(page.locator("html")).toHaveAttribute("data-copied-code", source)
      await expect(button).toBeFocused()
      await geometry(block, true)
      await page.evaluate(() => {
        document.documentElement.dataset.copyReject = "true"
      })
      await page.keyboard.press("Space")
      await expect(block.getByRole("status")).toHaveText(
        "No se ha podido copiar este fragmento de código al portapapeles",
      )
      await expect(button).toBeFocused()
      await geometry(block, true)
    }
  }
})

test("CodeBlock unbroken labels and enlarged text keep local scrolling @browser-matrix", async ({ page }) => {
  const label = "Copiar".repeat(40)
  await page.setViewportSize({ width: 320, height: 1000 })
  await page.goto(`${story}&args=labels.copy:${label}`)
  const fixture = page.locator("[data-code-block-responsive-fixture]")
  await fixture.evaluate((el) => {
    el.style.inlineSize = "304px"
    el.style.maxInlineSize = "none"
  })
  const block = fixture.locator(".lq-code-block").first()
  await expect(block.locator(".lq-code-block-copy button")).toHaveText(label)
  await page.addStyleTag({ content: "html { font-size: 200%; }" })
  await geometry(block, true)
  const pre = block.locator("pre")
  const overflow = await pre.evaluate((el) => {
    el.scrollLeft = el.scrollWidth
    return { left: el.scrollLeft, scroll: el.scrollWidth, client: el.clientWidth }
  })
  expect(overflow.scroll).toBeGreaterThan(overflow.client)
  expect(overflow.left).toBeGreaterThan(0)
})
