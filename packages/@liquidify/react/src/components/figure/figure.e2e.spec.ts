import { expect, test } from "@playwright/test"

// Mutation-Probe: long unbroken/RTL caption geometry, explicit nowrap and child identity across caption changes.

for (const theme of ["light", "dark"]) {
  for (const width of [320, 1280]) {
    for (const fontSize of [16, 32]) {
      test(`Figure captions ${theme} ${width}px ${fontSize}px text @browser-matrix`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 })
        await page.emulateMedia({ colorScheme: theme as "light" | "dark" })
        await page.goto(`/iframe.html?id=composed-figure--caption-contracts&viewMode=story&globals=labTheme:${theme}`)
        await expect(page.locator("#figure-long figcaption")).toBeVisible()
        await page.evaluate((size) => {
          document.documentElement.style.fontSize = `${size}px`
        }, fontSize)
        for (const id of ["figure-long", "figure-rtl"]) {
          const dimensions = await page
            .locator(`#${id} figcaption`)
            .evaluate((node) => ({ client: node.clientWidth, scroll: node.scrollWidth }))
          expect(dimensions.scroll).toBeLessThanOrEqual(dimensions.client + 1)
        }
        const nowrap = await page
          .locator("#figure-nowrap figcaption")
          .evaluate((node) => ({ client: node.clientWidth, scroll: node.scrollWidth }))
        expect(nowrap.scroll).toBeGreaterThan(nowrap.client)
        const caption = page.locator("#figure-state figcaption")
        const id = await caption.getAttribute("id")
        if (id === null) throw new Error("Expected a generated caption ID")
        await page.getByRole("button", { name: "Count 0", exact: true }).click()
        await page.getByRole("button", { name: "Change caption", exact: true }).click()
        await expect(page.getByRole("button", { name: "Count 1", exact: true })).toBeVisible()
        await expect(caption).toHaveAttribute("id", id)
        await expect(caption.locator("em")).toHaveText("Rich caption")
        await expect(caption).not.toHaveClass(/lq-text/)
      })
    }
  }
}

test("Figure public composition @visual @browser-matrix", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/iframe.html?id=composed-figure--default&viewMode=story")
  await expect(page.getByRole("figure", { name: "A supplied diagram" })).toBeVisible()
  await expect(page.locator("#storybook-root")).toHaveScreenshot("figure-default.png", {
    maxDiffPixelRatio: 0.002,
    maxDiffPixels: 50,
  })
})
