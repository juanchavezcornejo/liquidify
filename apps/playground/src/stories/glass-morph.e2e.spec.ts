import { expect, test } from "@playwright/test"

test("shared material splits, unites, compacts, and reverses without replacing controls @browser-matrix", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto("/iframe.html?id=glass-mitosis--playground&viewMode=story")
  const group = page.getByRole("group", { name: "Library actions" })
  const path = group.locator("clipPath path")
  await expect(path).toHaveAttribute("d", /M/)
  await expect(group).toHaveAttribute("data-morph-animating", "false")
  const separated = await path.getAttribute("d")
  await page.getByRole("button", { name: "Save", exact: true }).click()
  await page.getByRole("button", { name: "united", exact: true }).click()
  await expect(group).toHaveAttribute("data-morph-animating", "true")
  await page.screenshot({ path: test.info().outputPath("uniting.png") })
  await expect(group).toHaveAttribute("data-morph-animating", "false")
  expect(await path.getAttribute("d")).not.toBe(separated)
  await page.screenshot({ path: test.info().outputPath("united.png") })
  await page.getByRole("button", { name: "compact", exact: true }).click()
  await expect(page.getByRole("button", { name: "Save", exact: true })).not.toBeVisible()
  await page.getByRole("button", { name: "Expand actions" }).click()
  await expect(group).toHaveAttribute("data-morph-animating", "false")
  await expect(page.getByRole("button", { name: "Save", exact: true })).toHaveAttribute("aria-pressed", "true")
  expect(await path.getAttribute("d")).toBe(separated)
  await page.screenshot({ path: test.info().outputPath("separated.png") })
})

test("reduced motion snaps geometry and keeps the compact control keyboard accessible @browser-matrix", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce", colorScheme: "dark" })
  await page.goto("/iframe.html?id=glass-mitosis--playground&viewMode=story&globals=labTheme:dark")
  const group = page.getByRole("group", { name: "Library actions" })
  await page.getByRole("button", { name: "compact", exact: true }).click()
  await expect(group).toHaveAttribute("data-morph-animating", "false")
  const restore = page.getByRole("button", { name: "Expand actions" })
  await restore.focus()
  await expect(restore).toBeFocused()
  await page.keyboard.press("Enter")
  await expect(page.getByRole("button", { name: "Search", exact: true })).toBeVisible()
  await expect(page.getByRole("button", { name: "Search", exact: true })).toBeFocused()
  await expect(group).toHaveAttribute("data-morph-animating", "false")
})
