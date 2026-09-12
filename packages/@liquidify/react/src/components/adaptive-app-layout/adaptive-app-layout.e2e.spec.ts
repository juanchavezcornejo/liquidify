import { expect, test } from "@playwright/test"
import { expectForcedColorsFocusRing } from "../../test-utils/forced-colors"

const story = (name: string) => `/iframe.html?id=templates-adaptive-app-layout--${name}&viewMode=story`
async function scroll(page: import("@playwright/test").Page, top: number) {
  await page.getByRole("main").evaluate(
    (node, value) =>
      new Promise<void>((resolve) => {
        node.addEventListener("scroll", () => resolve(), { once: true })
        node.scrollTop = value
      }),
    top,
  )
}

test("independent action groups retain drafts and dismiss only when requested @browser-matrix", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 720 })
  await page.goto(story("independent-action-groups"))
  await page.getByRole("textbox", { name: "Application draft" }).fill("Retain this")
  await page.getByRole("button", { name: "Expand top actions" }).click()
  await page.getByRole("button", { name: "Expand bottom actions" }).click()
  await expect(page.getByRole("button", { name: "Close top actions" })).toBeVisible()
  const top = page.getByRole("group", { name: "Top actions", exact: true })
  await top.getByRole("button", { name: "Count 0" }).click()
  await expect(top.getByRole("button", { name: "Count 1" })).toBeVisible()
  await top.getByRole("button", { name: "Done" }).focus()
  await top.getByRole("button", { name: "Done" }).click()
  await expect(page.getByRole("button", { name: "Expand top actions" })).toBeFocused()
  await expect(page.getByRole("button", { name: "Close bottom actions" })).toBeVisible()
  await expect(page.getByRole("textbox", { name: "Application draft" })).toHaveValue("Retain this")
})

test("independent scroll policies preserve field identity and keyboard recovery @browser-matrix", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 720 })
  await page.goto(story("independent-bars"))
  const draft = page.getByRole("textbox", { name: "Retained draft" })
  await draft.fill("Retained")
  const original = await draft.elementHandle()
  await page.getByRole("main").focus()
  await scroll(page, 200)
  const layout = page.locator(".lq-adaptive-app")
  await expect(layout).toHaveAttribute("data-top-state", "expanded")
  await expect(layout).toHaveAttribute("data-bottom-state", "minimized")
  const restore = page.getByRole("button", { name: "Restore draft" })
  await restore.focus()
  await restore.press("Enter")
  await expect(draft).toBeFocused()
  await expect(draft).toHaveValue("Retained")
  expect(await original?.evaluate((node) => node.isConnected)).toBe(true)
})

test("headless composition uses the caller's scroll surface @browser-matrix", async ({ page }) => {
  await page.goto(story("headless-shell"))
  await expect(page.getByRole("main", { name: "Custom scroll surface" })).toBeVisible()
  await scroll(page, 200)
  await expect(page.getByRole("button", { name: "Independent bottom controls" })).toHaveCount(0)
  await scroll(page, 100)
  await expect(page.getByRole("button", { name: "Independent bottom controls" })).toBeVisible()
})

test("portaled editing suspends only its registered bar @browser-matrix", async ({ page }) => {
  await page.goto(story("portal-interaction"))
  await page.getByRole("button", { name: "Open editor" }).click()
  await page.getByRole("textbox", { name: "Portaled draft" }).fill("Editing")
  await scroll(page, 200)
  const layout = page.locator(".lq-adaptive-app")
  await expect(layout).toHaveAttribute("data-top-state", "hidden")
  await expect(layout).toHaveAttribute("data-bottom-state", "expanded")
  await page.getByRole("button", { name: "Close editor" }).click()
  await scroll(page, 300)
  await expect(layout).toHaveAttribute("data-bottom-state", "hidden")
})

test("controlled sidebar works from application handlers and survives resizing @browser-matrix", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.goto(story("controlled-sidebar"))
  await page.getByRole("button", { name: "Close from sidebar" }).click()
  await expect(page.locator(".lq-adaptive-app")).toHaveAttribute("data-sidebar-hidden", "true")
  await page.setViewportSize({ width: 390, height: 720 })
  await page.setViewportSize({ width: 1280, height: 720 })
  await expect(page.locator(".lq-adaptive-app")).toHaveAttribute("data-sidebar-hidden", "true")
  await page.getByRole("button", { name: "Toggle externally" }).click()
  await expect(page.getByRole("button", { name: "Close from sidebar" })).toBeVisible()
})

for (const width of [640, 768, 1024, 1280, 1536]) {
  test(`default shell remains usable at ${width}px in platform modes @browser-matrix`, async ({ page }) => {
    await page.setViewportSize({ width, height: 720 })
    await page.goto(story("default-reusable-layout"))
    for (const platform of ["macos", "ios", "ipados"]) {
      await page.evaluate((value) => document.documentElement.setAttribute("data-platform", value), platform)
      await expect(page.getByRole("main")).toBeVisible()
      expect(await page.getByRole("main").evaluate((node) => node.clientWidth <= window.innerWidth)).toBe(true)
      await expect(page.locator(".lq-adaptive-app")).toHaveAttribute("data-top-state", "expanded")
    }
  })
}

test("composed controls retain forced-colors focus", async ({ page }) => {
  await page.goto("/iframe.html?id=templates-adaptive-app-layout--controlled-sidebar&viewMode=story")
  await expectForcedColorsFocusRing(page, page.getByRole("button", { name: "Workspace", exact: true }))
})

for (const state of ["focused", "disabled"] as const) {
  test(`composed controls ${state} @visual`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.emulateMedia({ reducedMotion: "reduce", colorScheme: "light" })
    const variant = state === "disabled" ? "disabled-controls" : "composed-controls"
    await page.goto(`/iframe.html?id=presentational-adaptiveapplayout--${variant}&viewMode=story`)
    const control = page.getByRole("button", { name: "Save", exact: true })
    if (state === "focused") {
      await page.keyboard.press("Tab")
      await control.focus()
      await expect(control).toBeFocused()
    } else {
      await expect(control).toBeDisabled()
    }
    await expect(page).toHaveScreenshot(`adaptive-app-layout-${state}.png`, {
      maxDiffPixelRatio: 0.002,
      maxDiffPixels: 50,
    })
  })
}
