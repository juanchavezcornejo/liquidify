import { expect, test } from "@playwright/test"

test.describe("consumer-owned text @browser-matrix", () => {
  test("updates names, formats, feedback and RTL without library words", async ({ page }) => {
    await page.goto("/iframe.html?id=regression-consumer-text--all-text&viewMode=story")
    await expect(page.getByRole("spinbutton", { name: "字 人数" })).toHaveAttribute("aria-valuenow", "2")
    await page.getByRole("button", { name: "字 追加", exact: true }).click()
    await expect(page.getByRole("spinbutton", { name: "字 人数" })).toHaveAttribute("aria-valuenow", "3")
    await expect(page.getByRole("status", { name: "字 処理中" })).toBeAttached()
    await expect(page.getByRole("grid", { name: "字 年月 2021/9" })).toBeVisible()
    await page.getByRole("button", { name: "字 翌月", exact: true }).click()
    await expect(page.getByRole("grid", { name: "字 年月 2021/10" })).toBeVisible()
    await page.evaluate(() =>
      Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: async () => {} } }),
    )
    await page.getByRole("button", { name: "字 複写", exact: true }).click()
    await expect(page.getByRole("button", { name: "字 複写済", exact: true })).toBeVisible()
    await page.getByRole("button", { name: "Cambiar texto" }).click()
    await expect(page.getByRole("spinbutton", { name: "ب 人数" })).toHaveAttribute("aria-valuenow", "3")
    await expect(page.getByRole("grid", { name: "ب 年月 2021/10" })).toBeVisible()
    await expect(page.getByRole("spinbutton", { name: "ب 人数" })).toHaveCSS("direction", "rtl")
    await page.getByText("ب 列", { exact: true }).click()
    await expect(page.getByRole("slider", { name: /ب 幅/ })).toHaveAttribute("aria-valuetext", /ب 幅値/)
    await page.getByRole("button", { name: /ب 移動行.*a/ }).click()
    await expect(page.locator(".lq-table-status")).toContainText("ب 移動中")
    await page.getByRole("button", { name: /ب 配置.*b after/ }).click()
    await expect(page.locator(".lq-table-status")).toContainText("ب 成功")
    await page.emulateMedia({ forcedColors: "active" })
    await expect(page.locator(".lq-gauge-forced-value")).toBeVisible()
    await expect(page.locator(".lq-gauge-forced-value")).toHaveText("ب 半分")
    const names = await page
      .locator("[aria-label], [aria-valuetext]")
      .evaluateAll((nodes) =>
        nodes.flatMap((node) => [node.getAttribute("aria-label"), node.getAttribute("aria-valuetext")]).filter(Boolean),
      )
    expect(names.join(" ")).not.toMatch(
      /Loading|Previous month|Next month|Increment|Decrement|Select all visible rows|Copy failed/,
    )
  })
  test("announces only consumer-formatted sheet heights", async ({ page }) => {
    await page.goto("/iframe.html?id=regression-consumer-text--resizing&viewMode=story")
    const resize = page.getByRole("button", { name: "字 高さ" })
    await expect(resize).toBeAttached()
    await resize.focus()
    await page.keyboard.press("ArrowUp")
    await expect(page.locator(".lq-sheet-resize-status")).toHaveText("字 高さ値 100")
    await page.keyboard.press("ArrowDown")
    await expect(page.locator(".lq-sheet-resize-status")).toHaveText("字 高さ値 50")
  })
})
