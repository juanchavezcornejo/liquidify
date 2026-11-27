/** Mutation-Probe: dropping consumed-click capture makes the nested native-submit assertion fail. */
import { expect, test } from "@playwright/test"

const story = "/iframe.html?id=presentational-contextmenu--audit-contracts&viewMode=story"
test.describe("ContextMenu audit contracts", { tag: "@browser-matrix" }, () => {
  test("long-press opens without primary source activation, then normal clicks still submit", async ({ page }) => {
    await page.goto(story)
    const button = page.getByRole("button", { name: "Native submit" })
    const box = await button.boundingBox()
    if (!box) throw new Error("Missing source button")
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
    await page.mouse.down()
    await expect(page.getByRole("menu")).toBeVisible()
    await page.mouse.up()
    await expect(page.getByText("Clicks: 0; submits: 0", { exact: true })).toBeVisible()
    await page.keyboard.press("Escape")
    await button.click()
    await expect(page.getByText("Clicks: 1; submits: 1", { exact: true })).toBeVisible()
    await button.press("Enter")
    await expect(page.getByText("Clicks: 2; submits: 2", { exact: true })).toBeVisible()
  })

  test("outside movement and release cancel the hold", async ({ page }) => {
    await page.goto(story)
    const box = await page.locator(".lq-context-menu-source").boundingBox()
    if (!box) throw new Error("Missing source")
    await page.mouse.move(box.x + 5, box.y + 5)
    await page.mouse.down()
    await page.mouse.move(5, 5)
    await page.mouse.up()
    await page.waitForTimeout(650)
    await expect(page.getByRole("menu")).toHaveCount(0)
  })

  test("replacement at index zero receives real DOM focus", async ({ page }) => {
    await page.goto(story)
    await page.getByRole("button", { name: "Open then replace first" }).click()
    await expect(page.getByRole("menuitem", { name: "Copy", exact: true })).toBeFocused()
    await expect(page.getByRole("menuitem", { name: "New action" })).toBeFocused()
  })

  test("local direction changes reach portal text and logical placement", async ({ page }) => {
    await page.goto(story)
    await page.getByRole("button", { name: "Open then change direction" }).click()
    await expect(page.getByRole("menu")).toHaveAttribute("dir", "rtl")
    await expect(page.getByRole("menu")).toHaveAttribute("dir", "ltr")
    await expect(page.locator(".lq-context-menu-source")).not.toHaveAttribute("aria-expanded")
    await expect(page.getByRole("group", { name: "Message actions", exact: true })).toBeVisible()
  })

  for (const key of ["Tab", "Shift+Tab"])
    test(`${key} dismisses without restoring source focus`, async ({ page }) => {
      await page.goto(story)
      const source = page.getByRole("group", { name: "Message actions", exact: true })
      await source.press("Enter")
      await expect(page.getByRole("menuitem", { name: "Copy", exact: true })).toBeFocused()
      await page.keyboard.press(key)
      await expect(page.getByRole("menu")).toHaveCount(0)
      await expect(source).not.toBeFocused()
    })
})
