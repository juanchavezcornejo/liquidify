import { expect, test } from "@playwright/test"

for (const [story, surfaces] of [
  ["control-group-to-buttons", 3],
  ["button-to-three-buttons", 3],
  ["panel-to-three-panels", 3],
  ["button-to-text-field-and-close", 2],
] as const) {
  test(`${story} splits and reunites real surfaces @browser-matrix`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    const errors: string[] = []
    page.on("pageerror", (error) => errors.push(error.message))
    await page.goto(`/iframe.html?id=motion-mitosis--${story}&viewMode=story`)
    const group = page.locator("[data-glass-morph-group]")
    const active = group.locator('[data-morph-present="true"] [data-glass-morph-surface="shared"]')
    await expect(active).toHaveCount(1)
    await page.getByRole("button", { name: "Uncollapse", exact: true }).click()
    await expect(group).toHaveAttribute("data-morph-animating", "false")
    await expect(active).toHaveCount(surfaces)
    await expect(group.locator("clipPath path")).toHaveAttribute("d", /M/)
    const bounds = await active.evaluateAll((nodes) =>
      nodes.map((node) => {
        const rect = node.getBoundingClientRect()
        return { left: rect.left, right: rect.right, width: rect.width }
      }),
    )
    for (const rect of bounds) {
      expect(rect.width).toBeGreaterThan(0)
      expect(rect.left).toBeGreaterThanOrEqual(0)
      expect(rect.right).toBeLessThanOrEqual(390)
    }
    await page.screenshot({ path: test.info().outputPath(`${story}-expanded.png`) })
    await page.getByRole("button", { name: "Collapse", exact: true }).click()
    await expect(group).toHaveAttribute("data-morph-animating", "false")
    await expect(active).toHaveCount(1)
    expect(errors).toEqual([])
  })
}

test("search preserves its draft through close and Escape @browser-matrix", async ({ page }) => {
  await page.goto("/iframe.html?id=motion-mitosis--button-to-text-field-and-close&viewMode=story")
  const group = page.locator("[data-glass-morph-group]")
  await page.getByRole("button", { name: "Search", exact: true }).click()
  await expect(group).toHaveAttribute("data-morph-animating", "false")
  const input = page.getByRole("textbox", { name: "Search", exact: true })
  await input.fill("Keep this search")
  await page.getByRole("button", { name: "Close search", exact: true }).click()
  await expect(page.getByRole("button", { name: "Uncollapse", exact: true })).toBeFocused()
  await expect(group).toHaveAttribute("data-morph-animating", "false")
  await page.getByRole("button", { name: "Uncollapse", exact: true }).click()
  await expect(group).toHaveAttribute("data-morph-animating", "false")
  await expect(input).toHaveValue("Keep this search")
  await input.press("Escape")
  await expect(page.getByRole("button", { name: "Uncollapse", exact: true })).toBeFocused()
  await expect(input).toBeHidden()
})
