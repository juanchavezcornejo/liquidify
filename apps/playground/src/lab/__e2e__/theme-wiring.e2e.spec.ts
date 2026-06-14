import { expect, test } from "@playwright/test"

/**
 * Runtime confirmation of the theme/font wiring fix (LQ-533, commit c5da9e7).
 *
 * A glass surface must inherit the `<Theme>` scheme so `light-dark()` tokens
 * resolve to the provider, NOT the OS `prefers-color-scheme`. The lab wraps
 * every story in `<Theme type={labTheme}>` (set here via the `globals` param);
 * the OS scheme is emulated *opposite* the Theme to prove the provider wins.
 *
 * The deterministic proof is the computed `color-scheme` on `.lq-glass` (it is
 * what drives `light-dark()`); the resolved `color` is checked too — dark→white
 * is variant-independent, light is only asserted "not white" since the macOS
 * label is #1d1d1f, not pure black.
 */
const ENGINE = "engine--default"
const story = (theme: string) => `/iframe.html?id=${ENGINE}&globals=labTheme:${theme}`
const WHITE = "rgb(255, 255, 255)"

async function read(page: import("@playwright/test").Page) {
  await page.waitForSelector(".lq-glass")
  return page
    .locator(".lq-glass")
    .first()
    .evaluate((n) => {
      const cs = getComputedStyle(n)
      return { scheme: cs.colorScheme, color: cs.color, font: cs.fontFamily }
    })
}

test.describe("Theme + font wiring (@theme)", () => {
  test("Theme=dark beats a light OS — surface resolves dark + white text", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light" })
    await page.goto(story("dark"))
    const { scheme, color } = await read(page)
    expect(scheme).toBe("dark")
    expect(color).toBe(WHITE)
  })

  test("Theme=light beats a dark OS — surface resolves light + dark text", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "dark" })
    await page.goto(story("light"))
    const { scheme, color } = await read(page)
    expect(scheme).toBe("light")
    expect(color).not.toBe(WHITE)
  })

  test("Theme=system follows the OS scheme", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "dark" })
    await page.goto(story("system"))
    const { scheme, color } = await read(page)
    expect(scheme).toBe("light dark")
    expect(color).toBe(WHITE)
  })

  test("font-family resolves to the token stack (Inter)", async ({ page }) => {
    await page.goto(story("light"))
    const { font } = await read(page)
    expect(font).toContain("Inter")
  })
})

test.describe("None background = theme solid (@theme)", () => {
  const none = (theme: string) => `/iframe.html?id=${ENGINE}&globals=labBackground:none;labTheme:${theme}`
  async function bg(page: import("@playwright/test").Page) {
    await page.waitForSelector('[data-lab-background="none"]')
    return page
      .locator('[data-lab-background="none"]')
      .first()
      .evaluate((n) => getComputedStyle(n).backgroundColor)
  }

  test("None is white under Theme=light (beats a dark OS)", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "dark" })
    await page.goto(none("light"))
    expect(await bg(page)).toBe("rgb(255, 255, 255)")
  })

  test("None is black under Theme=dark (beats a light OS)", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light" })
    await page.goto(none("dark"))
    expect(await bg(page)).toBe("rgb(0, 0, 0)")
  })
})
