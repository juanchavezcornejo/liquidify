import { expect, type Page, test } from "@playwright/test"

const story = (name = "scroll-minimize") => `/iframe.html?id=templates-navigation-split-view--${name}&viewMode=story`
const app = (page: Page) => page.locator(".lq-adaptive-app")
const scroll = (page: Page, top: number) =>
  page.getByRole("main").evaluate((node, value) => {
    const target = Math.max(0, Math.min(value, node.scrollHeight - node.clientHeight))
    if (node.scrollTop === target) return
    return new Promise<void>((resolve) => {
      node.addEventListener("scroll", () => resolve(), { once: true })
      node.scrollTop = target
    })
  }, top)
const settled = (page: Page) => expect(page.locator('[data-morph-animating="true"]')).toHaveCount(0)

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 720 })
})

test("minimize keeps navigation reachable, emits distinct callbacks, and restores on reverse scroll @browser-matrix", async ({
  page,
}) => {
  const errors: string[] = []
  page.on("pageerror", (error) => errors.push(error.message))
  await page.goto(story())
  const status = page.getByLabel("Scroll state")
  await expect(status).toHaveText("expanded; transitions: 0; hide: 0; show: 0")
  const navigation = page.locator(".lq-adaptive-mobile-navigation")
  const node = await navigation.elementHandle()
  const height = await page.getByRole("main").evaluate((element) => element.scrollHeight)
  await scroll(page, 200)
  await expect(status).toHaveText("minimized; transitions: 1; hide: 0; show: 0")
  await settled(page)
  await expect(page.getByRole("button", { name: "Expand navigation" })).toBeInViewport()
  await expect(page.getByRole("button", { name: "Expand actions" })).toBeInViewport()
  await expect(page.getByRole("navigation", { name: "Primary", exact: true })).toHaveCount(0)
  expect(await node?.evaluate((element) => element.isConnected)).toBe(true)
  expect(await page.getByRole("main").evaluate((element) => element.scrollHeight)).toBe(height)
  await scroll(page, 300)
  await expect(status).toHaveText("minimized; transitions: 1; hide: 0; show: 0")
  await scroll(page, 240)
  await expect(status).toHaveText("expanded; transitions: 2; hide: 0; show: 0")
  await settled(page)
  await expect(page.getByRole("navigation", { name: "Primary", exact: true })).toBeVisible()
  expect(await node?.evaluate((element) => element.isConnected)).toBe(true)
  expect(errors).toEqual([])
})

test("compact trigger survives keyboard focus and expands without navigation @browser-matrix", async ({ page }) => {
  await page.goto(story())
  await scroll(page, 200)
  const trigger = page.getByRole("button", { name: "Expand navigation" })
  await trigger.focus()
  await expect(app(page)).toHaveAttribute("data-scroll-state", "minimized")
  await trigger.press("Enter")
  await expect(app(page)).toHaveAttribute("data-scroll-state", "expanded")
  await expect(page.locator('.lq-adaptive-mobile-navigation [aria-current="page"]')).toBeFocused()
  await expect(page.getByRole("heading", { name: "Your collection" })).toBeVisible()
  expect(await page.getByRole("main").evaluate((node) => node.scrollTop)).toBe(200)
})

test("minimize reverses in flight, stays compact at the bottom, and resets at the top @browser-matrix", async ({
  page,
}) => {
  await page.goto(story())
  await scroll(page, 200)
  await expect(app(page)).toHaveAttribute("data-scroll-state", "minimized")
  await page.screenshot({ path: test.info().outputPath("minimize-in-flight.png") })
  await scroll(page, 175)
  await expect(app(page)).toHaveAttribute("data-scroll-state", "expanded")
  await settled(page)
  await scroll(page, 400)
  await expect(app(page)).toHaveAttribute("data-scroll-state", "minimized")
  await page.getByRole("main").evaluate((node) => {
    node.scrollTop = node.scrollHeight
  })
  await settled(page)
  await expect(app(page)).toHaveAttribute("data-scroll-state", "minimized")
  await page.screenshot({ path: test.info().outputPath("minimized.png") })
  await scroll(page, 0)
  await expect(app(page)).toHaveAttribute("data-scroll-state", "expanded")
  await settled(page)
  await page.screenshot({ path: test.info().outputPath("expanded.png") })
})

test("custom field retains its DOM and draft, and focus prevents minimization @browser-matrix", async ({ page }) => {
  await page.goto(story("minimize-custom-regions"))
  const field = page.getByRole("searchbox", { name: "Search draft" })
  await field.fill("Uncontrolled draft")
  const node = await field.elementHandle()
  await scroll(page, 200)
  await expect(app(page)).toHaveAttribute("data-scroll-state", "expanded")
  await page.getByRole("main").focus()
  await scroll(page, 220)
  await expect(app(page)).toHaveAttribute("data-scroll-state", "expanded")
  await scroll(page, 300)
  await expect(app(page)).toHaveAttribute("data-scroll-state", "minimized")
  await settled(page)
  expect(await node?.evaluate((element) => element.isConnected)).toBe(true)
  const trigger = page.getByRole("button", { name: "Expand search" })
  await trigger.focus()
  await trigger.press("Space")
  await expect(field).toBeFocused()
  await expect(field).toHaveValue("Uncontrolled draft")
  expect(await node?.evaluate((element) => element.isConnected)).toBe(true)
})

test("configuration, route, and content changes restore without another scroll @browser-matrix", async ({ page }) => {
  await page.goto(story("minimize-custom-regions"))
  await scroll(page, 200)
  await expect(app(page)).toHaveAttribute("data-scroll-state", "minimized")
  await page.getByRole("button", { name: "Toggle pinned" }).click()
  await expect(app(page)).toHaveAttribute("data-scroll-state", "expanded")
  await scroll(page, 300)
  await expect(app(page)).toHaveAttribute("data-scroll-state", "expanded")
  await page.getByRole("button", { name: "Toggle pinned" }).click()
  await scroll(page, 400)
  await expect(app(page)).toHaveAttribute("data-scroll-state", "minimized")
  await page.getByRole("button", { name: "Change route" }).click()
  await expect(app(page)).toHaveAttribute("data-scroll-state", "expanded")
  await scroll(page, 500)
  await expect(app(page)).toHaveAttribute("data-scroll-state", "minimized")
  await page.getByRole("button", { name: "Toggle suspension" }).click()
  await expect(app(page)).toHaveAttribute("data-scroll-state", "expanded")
  await scroll(page, 600)
  await expect(app(page)).toHaveAttribute("data-scroll-state", "expanded")
  await page.getByRole("button", { name: "Toggle suspension" }).click()
  await scroll(page, 700)
  await expect(app(page)).toHaveAttribute("data-scroll-state", "minimized")
  await page.getByRole("button", { name: "Toggle short content" }).click()
  await expect(app(page)).toHaveAttribute("data-scroll-state", "expanded")
})

test("responsive minimize restores desktop controls and leaves the sidebar independent @browser-matrix", async ({
  page,
}) => {
  await page.goto(story())
  await scroll(page, 200)
  await expect(app(page)).toHaveAttribute("data-scroll-state", "minimized")
  await page.setViewportSize({ width: 1280, height: 720 })
  await expect(app(page)).toHaveAttribute("data-scroll-state", "expanded")
  await expect(page.getByRole("button", { name: "Hide sidebar" })).toBeVisible()
  await scroll(page, 400)
  await expect(app(page)).toHaveAttribute("data-scroll-state", "expanded")
  await expect(page.getByRole("navigation", { name: "Library sidebar" })).toBeVisible()
  await page.getByRole("button", { name: "Hide sidebar" }).click()
  await page.setViewportSize({ width: 390, height: 720 })
  await expect(app(page)).toHaveAttribute("data-scroll-layout", "compact")
  await page.getByRole("main").focus()
  await scroll(page, 600)
  await expect(app(page)).toHaveAttribute("data-scroll-state", "minimized")
  await page.setViewportSize({ width: 1280, height: 720 })
  await expect(app(page)).toHaveAttribute("data-scroll-state", "expanded")
  await expect(page.getByRole("button", { name: "Show sidebar" })).toBeVisible()
})

test("reduced motion snaps to usable compact controls and updates live @browser-matrix", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto(story())
  await scroll(page, 200)
  await expect(app(page)).toHaveAttribute("data-scroll-state", "minimized")
  await settled(page)
  await expect(page.getByRole("button", { name: "Expand navigation" })).toBeInViewport()
  await page.emulateMedia({ reducedMotion: "no-preference" })
  await scroll(page, 170)
  await expect(app(page)).toHaveAttribute("data-scroll-state", "expanded")
  await page.emulateMedia({ reducedMotion: "reduce" })
  await settled(page)
  await expect(page.getByRole("button", { name: "Search books" })).toBeVisible()
})

test("custom bar regions remain reachable in narrow LTR and RTL layouts @browser-matrix", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 })
  await page.goto(story("both-bars-without-sidebar"))
  const bottom = page.locator(".lq-adaptive-navigation")
  for (const direction of ["ltr", "rtl"]) {
    await app(page).evaluate((node, value) => {
      node.setAttribute("dir", value)
    }, direction)
    await scroll(page, 0)
    await expect(app(page)).toHaveAttribute("data-scroll-state", "expanded")
    await settled(page)
    const check = async () => {
      const controls = bottom.getByRole("button").or(bottom.getByRole("searchbox"))
      for (const control of await controls.all()) {
        await expect(control).toBeInViewport()
        // A real trial click checks clipping and overlap, without changing navigation.
        await control.click({ trial: true, timeout: 3000 })
      }
    }
    await check()
    await scroll(page, 200)
    await expect(app(page)).toHaveAttribute("data-scroll-state", "minimized")
    await settled(page)
    await check()
    await page.screenshot({ path: test.info().outputPath(`custom-${direction}.png`) })
  }
})

test("wide opt-in minimizes declared regions without moving the open sidebar @browser-matrix", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.goto(story("wide-minimize"))
  const sidebar = page.getByRole("navigation", { name: "Library sidebar" })
  const bounds = await sidebar.boundingBox()
  await scroll(page, 200)
  await expect(app(page)).toHaveAttribute("data-scroll-state", "minimized")
  await settled(page)
  await expect(page.getByRole("button", { name: "Expand actions" })).toBeInViewport()
  await expect(page.getByRole("button", { name: "Expand destinations" })).toBeInViewport()
  await expect(page.getByRole("button", { name: "Hide sidebar" })).toBeInViewport()
  expect(await sidebar.boundingBox()).toEqual(bounds)
})

test("active pointers and composition suspend minimization without accumulating stale travel @browser-matrix", async ({
  page,
}) => {
  await page.goto(story("minimize-custom-regions"))
  const field = page.getByRole("searchbox", { name: "Search draft" })
  await field.dispatchEvent("pointerdown", { pointerId: 7, pointerType: "touch" })
  await scroll(page, 200)
  await expect(app(page)).toHaveAttribute("data-scroll-state", "expanded")
  await field.dispatchEvent("pointercancel", { pointerId: 7, pointerType: "touch" })
  await scroll(page, 220)
  await expect(app(page)).toHaveAttribute("data-scroll-state", "expanded")
  await field.dispatchEvent("compositionstart", { data: "a" })
  await scroll(page, 400)
  await expect(app(page)).toHaveAttribute("data-scroll-state", "expanded")
  await field.dispatchEvent("compositionend", { data: "a" })
  await scroll(page, 420)
  await expect(app(page)).toHaveAttribute("data-scroll-state", "expanded")
  await scroll(page, 500)
  await expect(app(page)).toHaveAttribute("data-scroll-state", "minimized")
})
