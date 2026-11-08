import { expect, test } from "@playwright/test"
import { expectForcedColorsFocusRing } from "../../test-utils/forced-colors"

const story = (name: string) => `/iframe.html?id=templates-navigation-split-view--${name}&viewMode=story`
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
  await page.goto("/iframe.html?id=controls-navigationsplitview--composed-controls&viewMode=story")
  await expectForcedColorsFocusRing(page, page.getByRole("button", { name: "Save", exact: true }))
})

for (const state of ["focused", "disabled"] as const) {
  test(`composed controls ${state} @visual`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.emulateMedia({ reducedMotion: "reduce", colorScheme: "light" })
    const variant = state === "disabled" ? "disabled-controls" : "composed-controls"
    await page.goto(`/iframe.html?id=controls-navigationsplitview--${variant}&viewMode=story`)
    const control = page.getByRole("button", { name: "Save", exact: true })
    if (state === "focused") {
      await page.keyboard.press("Tab")
      await control.focus()
      await expect(control).toBeFocused()
    } else {
      await expect(control).toBeDisabled()
    }
    await expect(page).toHaveScreenshot(`navigation-split-view-${state}.png`, {
      maxDiffPixelRatio: 0.002,
      maxDiffPixels: 50,
    })
  })
}

for (const columns of ["two", "three"] as const) {
  test(`${columns} columns collapse to an accessible compact stack and preserve back focus @browser-matrix`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.goto(`/iframe.html?id=controls-navigationsplitview--${columns}-columns&viewMode=story`)
    await expect(page.getByRole("heading", { name: "Folders", exact: true })).toBeVisible()
    const opener = page.getByRole("button", {
      name: columns === "three" ? "Open folder" : "Open document",
      exact: true,
    })
    await opener.click()
    if (columns === "three") {
      await expect(page.getByRole("heading", { name: "Documents", exact: true })).toBeFocused()
      await page.getByRole("button", { name: "Open document", exact: true }).click()
    }
    await expect(page.getByRole("heading", { name: "Document", exact: true })).toBeFocused()
    expect(await page.locator(".lq-adaptive-app").evaluate((node) => node.scrollWidth <= node.clientWidth + 1)).toBe(
      true,
    )
    await page.getByRole("button", { name: "Back", exact: true }).click()
    if (columns === "three") {
      await expect(page.getByRole("button", { name: "Open document", exact: true })).toBeFocused()
      await page.getByRole("button", { name: "Back", exact: true }).click()
    }
    await expect(opener).toBeFocused()
    await page.setViewportSize({ width: 1440, height: 900 })
    await expect(page.getByRole("heading", { name: "Folders", exact: true })).toBeVisible()
    await expect(page.getByRole("heading", { name: "Document", exact: true })).toBeVisible()
    if (columns === "three") {
      await expect(page.getByRole("heading", { name: "Documents", exact: true })).toBeVisible()
      const regions = await page
        .locator(".lq-adaptive-navigation-surface, .lq-navigation-split-content, main")
        .evaluateAll((nodes) => nodes.map((node) => node.getBoundingClientRect().toJSON()))
      const ordered = regions.sort((a, b) => a.left - b.left)
      expect(required(ordered[0]).right).toBeLessThanOrEqual(required(ordered[1]).left + 1)
      expect(required(ordered[1]).right).toBeLessThanOrEqual(required(ordered[2]).left + 1)
    }
  })
}

for (const columns of ["two", "three"] as const) {
  test(`${columns} column visibility and independent bar combinations preserve geometry @browser-matrix`, async ({
    page,
  }) => {
    test.setTimeout(90_000)
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.goto(`/iframe.html?id=controls-navigationsplitview--${columns}-column-visibility&viewMode=story`)
    for (const width of [390, 1440]) {
      await page.setViewportSize({ width, height: 1000 })
      for (const [top, bottom] of [
        [false, false],
        [true, false],
        [true, true],
        [false, true],
      ]) {
        for (const [region, enabled] of [
          ["top", top],
          ["bottom", bottom],
        ] as const) {
          const button = page.getByRole("button", { name: `${enabled ? "Show" : "Hide"} ${region} bar`, exact: true })
          if (await button.count()) await button.click()
        }
        for (const value of ["automatic", "all", "doubleColumn", "detailOnly"]) {
          await page.getByRole("button", { name: value, exact: true }).click()
          await expect(page.getByRole("heading", { name: "Detail", exact: true })).toBeVisible()
          const sidebarVisible =
            width >= 768 &&
            (value === "automatic" || value === "all" || (columns === "two" && value === "doubleColumn"))
          await expect(page.getByRole("heading", { name: "Folders", exact: true })).toHaveCount(sidebarVisible ? 1 : 0)
          const contentVisible = width >= 768 && columns === "three" && value !== "detailOnly"
          await expect(page.getByRole("heading", { name: "Documents", exact: true })).toHaveCount(
            contentVisible ? 1 : 0,
          )
          expect(
            await page.locator(".lq-adaptive-app").evaluate((node) => node.scrollWidth <= node.clientWidth + 1),
          ).toBe(true)
          if (width >= 768 && !sidebarVisible && !top) {
            const toggle = await page.getByRole("button", { name: "Show sidebar", exact: true }).boundingBox()
            const heading = await page
              .getByRole("heading", { name: contentVisible ? "Documents" : "Detail", exact: true })
              .boundingBox()
            expect(required(heading).y).toBeGreaterThanOrEqual(required(toggle).y + required(toggle).height)
          }
        }
      }
    }
  })
}

function required<T>(value: T | null | undefined): T {
  if (value == null) throw new Error("Expected fixture value to exist")
  return value
}
