/** Mutation-Probe: restore the separate cap transition or hide the forced-colors value to reproduce these failures. */
import { expect, test } from "@playwright/test"

const STORY = "/iframe.html?id=regression-gauge--audit&viewMode=story"
test.describe("Gauge audit fixes", { tag: "@browser-matrix" }, () => {
  for (const theme of ["light", "dark"] as const) {
    test(`forced colors preserves each displayed level (${theme})`, async ({ page }) => {
      await page.emulateMedia({ forcedColors: "active", colorScheme: theme, reducedMotion: "reduce" })
      await page.goto(`${STORY}&globals=labTheme:${theme}`, { waitUntil: "domcontentloaded" })
      for (const variant of ["linearCapacity", "accessoryCircularCapacity", "accessoryLinear", "accessoryCircular"]) {
        const meter = page.locator(`[data-case="${variant}"] .lq-gauge`)
        await expect(meter.locator(".lq-gauge-forced-value")).toBeVisible()
        await expect(meter.locator(".lq-gauge-forced-value")).toContainText("68%")
        await expect(meter).toHaveAttribute("aria-valuemin", "0")
        await expect(meter).toHaveAttribute("aria-valuemax", "1")
      }
      await page.getByRole("button", { name: "Update gauge", exact: true }).click()
      await expect(page.locator('[data-case="linearCapacity"] .lq-gauge-forced-value')).toContainText("20%")
    })
    test(`expanded circular labels remain separate (${theme})`, async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 900 })
      await page.goto(`${STORY}&globals=labTheme:${theme}`, { waitUntil: "domcontentloaded" })
      const label = page.locator('[data-case="expanded"] .lq-gauge-ring-label > .lq-text')
      const ring = page.locator('[data-case="expanded"] .lq-gauge-ring')
      const a = await label.boundingBox(),
        b = await ring.boundingBox()
      expect(a).not.toBeNull()
      expect(b).not.toBeNull()
      if (!a || !b) throw new Error("Expected a visible circular label and ring")
      expect(a.x).toBeGreaterThan(b.x)
      expect(a.x + a.width).toBeLessThan(b.x + b.width)
      expect(await ring.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1)
      const min = await page.locator('[data-case="expanded-bounds"] .lq-gauge-arc-min').boundingBox()
      const max = await page.locator('[data-case="expanded-bounds"] .lq-gauge-arc-max').boundingBox()
      if (!min || !max) throw new Error("Expected both visible bound captions")
      expect(min.x + min.width).toBeLessThanOrEqual(max.x)
    })
  }
  test("real app contrast updates the standalone root and tint", async ({ page }) => {
    await page.goto(STORY, { waitUntil: "domcontentloaded" })
    const meter = page.locator('[data-case="linearCapacity"] .lq-gauge')
    const before = await meter.locator(".lq-gauge-fill").evaluate((el) => getComputedStyle(el).backgroundColor)
    await page.getByRole("button", { name: "Toggle gauge contrast" }).click()
    await expect(meter).toHaveAttribute("data-glass-contrast", "on")
    await expect
      .poll(() => meter.locator(".lq-gauge-fill").evaluate((el) => getComputedStyle(el).backgroundColor))
      .not.toBe(before)
  })
  test("enlarged labels can move outside a square circular graphic", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 900 })
    await page.goto(STORY, { waitUntil: "domcontentloaded" })
    await page.locator('[data-case="expanded"] .lq-gauge-ring').waitFor()
    await page.evaluate(() => {
      document.documentElement.style.fontSize = "200%"
    })
    const ring = page.locator('[data-case="expanded"] .lq-gauge-ring')
    await expect(ring).toHaveAttribute("data-label-layout", "outside")
    const graphic = await ring.locator(".lq-gauge-ring-graphic").boundingBox()
    const label = await ring.locator(".lq-gauge-ring-label").boundingBox()
    if (!graphic || !label) throw new Error("Expected a visible circular graphic and caption")
    expect(Math.abs(graphic.width - graphic.height)).toBeLessThan(1)
    expect(label.y).toBeGreaterThanOrEqual(graphic.y + graphic.height)
  })
  test("reduced motion stops the circular end cap too", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.goto(STORY, { waitUntil: "domcontentloaded" })
    await page.getByRole("button", { name: "Update gauge" }).click()
    const ring = page.locator('[data-case="accessoryCircularCapacity"] .lq-gauge')
    expect(await ring.evaluate((el) => el.getAnimations({ subtree: true }).length)).toBe(0)
  })
  test("circular sweep and cap use the same interpolated fraction", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" })
    await page.goto(STORY, { waitUntil: "domcontentloaded" })
    const ring = page.locator('[data-case="accessoryCircularCapacity"] .lq-gauge')
    // Capture the transition at creation so a slow browser/driver round-trip
    // cannot let the short animation finish before its geometry is inspected.
    await ring.evaluate((el) => {
      el.addEventListener(
        "transitionrun",
        () => {
          for (const animation of el.getAnimations({ subtree: true })) animation.pause()
        },
        { once: true },
      )
    })
    await page.getByRole("button", { name: "Update gauge" }).click()
    const animations = await ring.evaluate((el) =>
      el.getAnimations({ subtree: true }).map((animation) => (animation as CSSTransition).transitionProperty),
    )
    expect(animations).toEqual(["--lq-gauge-fraction"])
  })
})
