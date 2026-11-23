import { expect, test } from "@playwright/test"
import { runAxeWithHigPolicy } from "../../test-utils/axe"
import { expectForcedColorsFocusRing } from "../../test-utils/forced-colors"

const story = (name = "default") => `/iframe.html?id=controls-sidebar--${name}&viewMode=story`

test("Sidebar focused and disabled state baselines @visual", async ({ page }) => {
  await page.goto(story())
  const nav = page.getByRole("navigation", { name: "Documentation" })
  await expect(nav.getByRole("button", { name: "Roadmap", exact: true })).toBeDisabled()
  await expect(nav).toHaveScreenshot("sidebar-disabled.png", {
    animations: "disabled",
    maxDiffPixelRatio: 0.002,
    maxDiffPixels: 50,
  })
  await page.keyboard.press("Tab")
  await nav.getByRole("button", { name: "Installation", exact: true }).focus()
  await expect(nav).toHaveScreenshot("sidebar-focused.png", {
    animations: "disabled",
    maxDiffPixelRatio: 0.002,
    maxDiffPixels: 50,
  })
})

test("Sidebar forced-colors focus ring remains visible", async ({ page }) => {
  await page.goto(story("controlled"))
  await expectForcedColorsFocusRing(page, page.getByRole("button", { name: "All documents", exact: true }))
})

test("Sidebar native keyboard selection and disclosure @browser-matrix", async ({ page, browserName }) => {
  await page.goto(story())
  const nav = page.getByRole("navigation", { name: "Documentation" })
  const installation = nav.getByRole("button", { name: "Installation", exact: true })
  await installation.focus()
  await page.keyboard.press("Enter")
  await expect(installation).toHaveAttribute("aria-current", "true")
  const group = nav.getByRole("button", { name: "Foundations", exact: true })
  await group.focus()
  await page.keyboard.press("Space")
  await expect(group).toHaveAttribute("aria-expanded", "true")
  // macOS WebKit's default keyboard preference skips buttons on plain Tab;
  // Option-Tab includes all native controls without changing component focus behavior.
  await page.keyboard.press(browserName === "webkit" ? "Alt+Tab" : "Tab")
  await expect(nav.getByRole("button", { name: "Materials", exact: true })).toBeFocused()
  await group.focus()
  await page.keyboard.press("Space")
  await expect(nav.getByRole("button", { name: "Materials", exact: true })).not.toBeVisible()
  await expect(installation).toHaveAttribute("aria-current", "true")
  expect(await runAxeWithHigPolicy(page, ".lq-sidebar")).toEqual([])
})

test("Sidebar bounded content scrolls independently and nested selection spans the column @browser-matrix", async ({
  page,
}) => {
  await page.goto(story())
  const nav = page.getByRole("navigation", { name: "Documentation" })
  const nested = nav.getByRole("button", { name: "Button", exact: true })
  await nested.click()
  await expect(nested).toHaveAttribute("aria-current", "true")
  const rootBox = await nav.getByRole("button", { name: "Overview", exact: true }).boundingBox()
  const nestedBox = await nested.boundingBox()
  expect(rootBox).not.toBeNull()
  expect(nestedBox).not.toBeNull()
  expect(nestedBox?.x).toBeCloseTo(rootBox?.x ?? 0, 1)
  expect(nestedBox?.width).toBeCloseTo(rootBox?.width ?? 0, 1)

  // The application owns height. Exercise a bounded host using existing tokens.
  await nav.evaluate((node) => {
    node.style.height = "calc(var(--lq-space-64) * 4)"
  })
  const header = nav.locator(".lq-sidebar-header")
  const footer = nav.locator(".lq-sidebar-footer")
  const content = nav.locator(".lq-sidebar-content")
  const headerBefore = await header.boundingBox()
  const footerBefore = await footer.boundingBox()
  expect(await content.evaluate((node) => node.scrollHeight > node.clientHeight)).toBe(true)
  await content.evaluate((node) => {
    node.scrollTop = node.scrollHeight
  })
  await expect.poll(() => content.evaluate((node) => node.scrollTop)).toBeGreaterThan(0)
  expect(await header.boundingBox()).toEqual(headerBefore)
  expect(await footer.boundingBox()).toEqual(footerBefore)
})

test("Sidebar controlled state and search are live @browser-matrix", async ({ page }) => {
  await page.goto(story("controlled"))
  await page.getByRole("button", { name: "Saved documents", exact: true }).click()
  await expect(page.getByText("Selection: saved", { exact: true })).toBeVisible()
  await page.getByRole("button", { name: "Clear selection", exact: true }).click()
  await expect(page.getByText("Selection: none", { exact: true })).toBeVisible()
  await page.getByRole("button", { name: "Toggle collections", exact: true }).click()
  await expect(page.getByRole("button", { name: "Collections", exact: true })).toHaveAttribute("aria-expanded", "false")
  await page.goto(story())
  await page.getByRole("searchbox", { name: "Search documentation" }).fill("Sidebar")
  await expect(page.getByRole("searchbox")).toHaveValue("Sidebar")
})

test("Sidebar wraps in RTL without horizontal overflow and supports reduced motion @browser-matrix", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 720 })
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto(story("rtl-and-long-labels"))
  const nav = page.getByRole("navigation", { name: "RTL navigation" })
  await expect(nav).toHaveAttribute("dir", "rtl")
  expect(await nav.evaluate((node) => node.scrollWidth <= node.clientWidth + 1)).toBe(true)
  const group = nav.getByRole("button", { name: "المكونات", exact: true })
  await group.click()
  await expect(group).toHaveAttribute("aria-expanded", "false")
  await expect(nav.getByRole("button", { name: /^Nested navigation/ })).not.toBeVisible()
  await expect(nav.getByRole("button", { name: /^A long documentation/ })).toHaveAttribute("aria-current", "true")
})

for (const scheme of ["light", "dark"] as const) {
  test(`Sidebar outer border stays at the frame while expanded groups scroll (${scheme}) @visual`, async ({ page }) => {
    await page.setViewportSize({ width: 700, height: 750 })
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.goto(`${story()}&globals=labTheme:${scheme}`)
    const nav = page.getByRole("navigation", { name: "Documentation" })
    await nav.getByRole("button", { name: "Foundations", exact: true }).click()
    await nav.evaluate((node) => {
      node.dataset.scrollArea = "sidebar"
      node.style.height = "calc(var(--lq-space-64) * 4)"
      node.scrollTop = 100
    })
    await expect.poll(() => nav.evaluate((node) => node.scrollTop)).toBe(100)
    await expect(nav).toHaveScreenshot(`sidebar-scrolling-${scheme}.png`, {
      animations: "disabled",
      maxDiffPixelRatio: 0.002,
      maxDiffPixels: 50,
    })
    await nav.evaluate((node) => {
      node.scrollTop = node.scrollHeight
    })
    await expect(nav.getByRole("button", { name: "Help and feedback" })).toBeInViewport()
  })
}
