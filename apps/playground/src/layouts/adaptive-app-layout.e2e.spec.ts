/* biome-ignore-all lint/style/noNonNullAssertion: visible geometry is asserted before use */
import { expect, test } from "@playwright/test"

const story = (name = "adaptive") => `/iframe.html?id=templates-navigation-split-view--${name}&viewMode=story`

for (const width of [390, 1280]) {
  test(`scroll hide slides bars outward and fires callbacks once at ${width}px @browser-matrix`, async ({ page }) => {
    await page.setViewportSize({ width, height: 720 })
    await page.goto(story("scroll-hide"))
    const main = page.getByRole("main")
    const top = page.locator(".lq-adaptive-toolbar")
    const bottom = page.locator(".lq-adaptive-navigation")
    const callbacks = page.getByLabel("Scroll callbacks")
    await expect(top).toBeInViewport()
    await expect(bottom).toBeInViewport()
    await expect(callbacks).toHaveText("Hide: 0; Show: 0")
    await main.evaluate((node) => {
      node.scrollTop = 200
    })
    await expect(callbacks).toHaveText("Hide: 1; Show: 0")
    await expect
      .poll(async () => (await top.boundingBox())!.y + (await top.boundingBox())!.height)
      .toBeLessThanOrEqual(0)
    await expect.poll(async () => (await bottom.boundingBox())!.y).toBeGreaterThanOrEqual(720)
    if (width === 1280) {
      const controls = page.locator(".lq-adaptive-sidebar-controls")
      await expect(controls).toBeInViewport()
      await expect(controls).toHaveCSS("transform", "none")
      await expect(page.getByRole("navigation", { name: "Library sidebar" })).toBeInViewport()
    }
    await main.evaluate(
      (node) =>
        new Promise<void>((resolve) => {
          node.addEventListener("scroll", () => resolve(), { once: true })
          node.scrollTop = 300
        }),
    )
    await expect.poll(() => main.evaluate((node) => node.scrollTop)).toBe(300)
    await expect(callbacks).toHaveText("Hide: 1; Show: 0")
    await main.evaluate((node) => {
      node.scrollTop = 240
    })
    await expect(callbacks).toHaveText("Hide: 1; Show: 1")
    await expect(top).toBeInViewport()
    await expect(bottom).toBeInViewport()
    await main.evaluate(
      (node) =>
        new Promise<void>((resolve) => {
          node.addEventListener("scroll", () => resolve(), { once: true })
          node.scrollTop = 180
        }),
    )
    await expect(callbacks).toHaveText("Hide: 1; Show: 1")
    if (width === 1280) {
      await page.getByRole("button", { name: "Hide sidebar" }).click()
      await main.focus()
      await main.evaluate((node) => {
        node.scrollTop = 400
      })
      await expect(callbacks).toHaveText("Hide: 2; Show: 1")
      const controls = page.locator(".lq-adaptive-sidebar-controls")
      await expect
        .poll(async () => {
          const rect = (await controls.boundingBox())!
          return rect.y + rect.height
        })
        .toBeLessThanOrEqual(0)
      await main.evaluate((node) => {
        node.scrollTop = 200
      })
      await expect(callbacks).toHaveText("Hide: 2; Show: 2")
      await expect(page.getByRole("button", { name: "Show sidebar" })).toBeInViewport()
    }
  })
}

test("bottom bar stays inside the viewport with sidebar open and closed @browser-matrix", async ({ page }) => {
  for (const width of [768, 1280, 1920]) {
    await page.setViewportSize({ width, height: 800 })
    await page.goto(story("both-bars"))
    for (const state of ["open", "closed", "reopened"]) {
      if (state === "closed") await page.getByRole("button", { name: "Hide sidebar" }).click()
      if (state === "reopened") await page.getByRole("button", { name: "Show sidebar" }).click()
      const bottom = (await page.locator(".lq-adaptive-bottom-bar").boundingBox())!
      const top = (await page.locator(".lq-adaptive-toolbar > .lq-bar-layout").boundingBox())!
      expect(bottom.x + bottom.width).toBeCloseTo(top.x + top.width, 0)
      expect(bottom.x + bottom.width).toBeLessThan(width)
      const done = page.getByRole("button", { name: "Done", exact: true })
      await expect(done).toBeInViewport()
      const button = (await done.boundingBox())!
      expect(button.x + button.width).toBeLessThanOrEqual(width - 15)
    }
  }
})

for (const variant of ["both-bars", "both-bars-without-sidebar"]) {
  test(`${variant} wires search, destinations, and Done to library state @browser-matrix`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 720 })
    await page.goto(story(variant))
    const sidebar = page.getByRole("navigation", { name: "Library sidebar" })
    if (variant === "both-bars") {
      await expect(sidebar).toBeVisible()
      await page.getByRole("button", { name: "Hide sidebar" }).click()
      await expect(sidebar).not.toBeVisible()
      await page.getByRole("button", { name: "Show sidebar" }).click()
    } else {
      await expect(sidebar).toHaveCount(0)
      await expect(page.locator(".lq-adaptive-sidebar-toggle")).toHaveCount(0)
      await expect(page.locator(".lq-adaptive-toolbar")).toHaveCSS("left", "0px")
    }
    const search = page.getByRole("searchbox", { name: "Search library from bottom bar" })
    await search.fill("noticing")
    await expect(page.locator(".lq-reading-book")).toHaveCount(1)
    await page.getByRole("button", { name: "Search books" }).click()
    await expect(page.getByRole("searchbox", { name: "Search library", exact: true })).toHaveValue("noticing")
    await page.getByRole("button", { name: "Done", exact: true }).click()
    await expect(search).toHaveValue("")
    await expect(page.locator(".lq-reading-book")).toHaveCount(12)
    await page
      .getByRole("navigation", { name: "Library destinations" })
      .getByRole("button", { name: "Saved", exact: true })
      .click()
    await expect(page.locator(".lq-reading-book")).toHaveCount(2)
    if (variant === "both-bars")
      await expect(sidebar.getByRole("button", { name: "Saved", exact: true })).toHaveAttribute("aria-current", "true")
    await page.setViewportSize({ width: 390, height: 844 })
    await expect(search).toBeVisible()
    await page
      .getByRole("navigation", { name: "Library destinations" })
      .getByRole("button", { name: "Reading", exact: true })
      .click()
    await expect(page.getByRole("heading", { name: "In progress", exact: true })).toBeVisible()
  })
}

test("both bars fill available space and preserve focus paint @browser-matrix", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.goto(story("both-bars"))
  await expect(page.getByRole("banner", { name: "Top bar" })).toBeVisible()
  await expect(page.getByRole("contentinfo", { name: "Bottom bar" })).toBeVisible()
  await expect(page.getByRole("complementary", { name: "App sidebar" })).toBeVisible()
  await expect(page.locator(".lq-adaptive-bar > .lq-bar-layout")).toHaveCount(2)
  await expect(page.locator(".lq-adaptive-bar aside")).toHaveCount(0)
  await page.getByRole("button", { name: "Search books" }).click()
  for (const selector of [".lq-adaptive-toolbar > .lq-bar-layout", ".lq-adaptive-bottom-bar"]) {
    const bar = page.locator(selector)
    await expect(async () => {
      const bounds = (await bar.boundingBox())!
      const center = (await bar.locator(".lq-bar-layout-center").boundingBox())!
      const items = (await bar.locator(".lq-bar-layout-end .lq-bar-layout-items").boundingBox())!
      if (selector === ".lq-adaptive-bottom-bar") {
        const start = (await bar.locator(".lq-bar-layout-start .lq-bar-layout-items").boundingBox())!
        expect(center.x - start.x - start.width).toBeCloseTo(16, 0)
      } else {
        expect(center.x).toBe(bounds.x)
      }
      expect(items.x - center.x - center.width).toBeCloseTo(16, 0)
    }).toPass()
    const button = bar.getByRole("button").last()
    await button.hover()
    await button.focus()
    await expect(bar.locator(".lq-bar-layout-end")).toHaveCSS("overflow", "visible")
    await expect(button).toBeFocused()
  }
})

test("sidebar toggle and toolbar controls use the same gap @browser-matrix", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.goto(story("spacious-gap"))
  await page.getByRole("button", { name: "Hide sidebar" }).click()
  await page.getByRole("button", { name: "Search books" }).click()
  await expect.poll(() => page.locator(".lq-adaptive-toolbar").evaluate((node) => node.getAnimations().length)).toBe(0)
  const toggle = (await page.locator(".lq-adaptive-sidebar-controls").boundingBox())!
  const center = (await page.locator(".lq-adaptive-toolbar .lq-bar-layout-center").boundingBox())!
  const actions = page.locator(".lq-adaptive-actions")
  const bounds = (await actions.boundingBox())!
  expect(center.x - toggle.x - toggle.width).toBeCloseTo(24, 0)
  expect(bounds.x - center.x - center.width).toBeCloseTo(24, 0)
  await expect(actions).toHaveCSS("gap", "24px")
})

test("search fills the toolbar without an empty left reservation @browser-matrix", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.goto(story())
  await page.getByRole("button", { name: "Hide sidebar" }).click()
  await page.getByRole("button", { name: "Search books" }).click()
  await expect(page.getByRole("searchbox")).toBeVisible()
  await expect(page.locator(".lq-adaptive-toolbar .lq-text-field")).toHaveAttribute("data-variant", "prominent")
  await expect.poll(() => page.locator(".lq-adaptive-toolbar").evaluate((node) => node.getAnimations().length)).toBe(0)
  const bar = (await page.locator(".lq-adaptive-toolbar > .lq-bar-layout").boundingBox())!
  const center = (await page.locator(".lq-adaptive-toolbar .lq-bar-layout-center").boundingBox())!
  const endItems = page.locator(".lq-adaptive-toolbar .lq-bar-layout-end .lq-bar-layout-items")
  const end = (await endItems.boundingBox())!
  const gap = await page
    .locator(".lq-adaptive-toolbar .lq-bar-layout-center")
    .evaluate((node) => Number.parseFloat(getComputedStyle(node).marginRight))
  expect(center.x).toBe(bar.x)
  expect(end.x - center.x - center.width).toBeCloseTo(gap, 0)
})

test("sidebar and toolbar share separation in both sidebar states @browser-matrix", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 })
  for (const [variant, spacing] of [
    ["compact-separation", 8],
    ["adaptive", 16],
    ["spacious-separation", 24],
  ] as const) {
    await page.goto(story(variant))
    const toggle = page.locator(".lq-adaptive-sidebar-toggle")
    const actions = page.locator(".lq-adaptive-actions")
    await expect(toggle).toBeVisible()
    const check = async () => {
      const row = await page.locator(".lq-adaptive-sidebar-controls").boundingBox()
      const bar = await actions.boundingBox()
      if (!row || !bar) throw new Error("Sidebar controls and actions must have visible bounds")
      expect(row.x).toBe(spacing)
      expect(row.y).toBe(spacing)
      expect(bar.y).toBe(row.y)
      expect(1280 - bar.x - bar.width).toBe(spacing)
    }
    await expect(check).toPass()
    await toggle.click()
    // Geometry belongs to the settled sidebar transition; retain exact token gaps.
    await expect(check).toPass()
  }
})

test("template buttons retain standalone component styling @browser-matrix", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.goto(story())
  await expect(page.getByRole("button", { name: "Search books" })).toBeVisible()
  await expect(page.locator(".lq-adaptive-navigation-stack .lq-glass-morph-group")).toHaveCount(0)
  for (const name of ["Search books", "Reverse book order", "Hide sidebar"]) {
    const button = page.getByRole("button", { name, exact: true })
    await expect(button).toHaveAttribute("data-variant", "glass")
    const styles = await button.evaluate((node) => {
      const clone = node.cloneNode(true) as HTMLElement
      node.closest(".lq-adaptive-app")?.parentElement?.append(clone)
      const properties = ["border-radius", "padding", "min-width", "min-height", "color"]
      // Enrolled controls intentionally transfer optical paint to their shared surface.
      if (!node.hasAttribute("data-glass-morph-surface")) properties.push("background-color", "box-shadow")
      const read = (element: Element) =>
        properties.map((property) => getComputedStyle(element).getPropertyValue(property))
      const result = { actual: read(node), standalone: read(clone) }
      clone.remove()
      return result
    })
    expect(styles.actual).toEqual(styles.standalone)
  }
})

test("sidebar slides in both directions without resizing its content @browser-matrix", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" })
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.goto(story())
  const surface = page.locator(".lq-adaptive-navigation-surface")
  const panel = page.locator(".lq-adaptive-desktop-sidebar")
  const initialWidth = await surface.evaluate((node) => node.getBoundingClientRect().width)
  const initialX = await surface.evaluate((node) => node.getBoundingClientRect().x)
  for (const name of ["Hide sidebar", "Show sidebar"]) {
    await page.getByRole("button", { name, exact: true }).click()
    const midpoint = await surface.evaluate((node) => {
      const animation = node
        .getAnimations()
        .find((item) => item instanceof CSSTransition && item.transitionProperty === "transform")
      if (!animation) throw new Error("Expected sidebar transform transition")
      animation.pause()
      animation.currentTime = 120
      const { x, width } = node.getBoundingClientRect()
      animation.finish()
      return { x, width }
    })
    expect(midpoint.width).toBe(initialWidth)
    expect(midpoint.x).toBeLessThan(initialX)
    expect(midpoint.x).toBeGreaterThan(-initialWidth)
  }
  await expect(surface).toBeVisible()
  await page.getByRole("button", { name: "Hide sidebar" }).click()
  await expect(panel).toHaveAttribute("inert", "")
  await page.getByRole("button", { name: "Show sidebar" }).click()
  await expect.poll(() => surface.evaluate((node) => node.getBoundingClientRect().width)).toBe(initialWidth)
  await expect(surface).toHaveCSS("clip-path", "none")
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.getByRole("button", { name: "Hide sidebar" }).click()
  await expect(surface).not.toBeVisible()
  await expect(surface).toHaveCSS("transition-duration", "0s")
})

for (const variant of ["adaptive", "immersive", "always-visible", "visual-debug"]) {
  test(`${variant} shares Sidebar selection with mobile navigation @browser-matrix`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 720 })
    await page.goto(story(variant))
    const sidebar = page.getByRole("navigation", { name: "Library sidebar" })
    await expect(sidebar).toHaveClass(/lq-sidebar/)
    await expect(sidebar).toBeVisible()
    await expect(page.locator(".lq-adaptive-toolbar-title")).toHaveCount(0)
    await expect(page.getByRole("button", { name: "Expand navigation" })).toHaveCount(0)
    await expect(page.getByRole("navigation", { name: "Primary" })).not.toBeVisible()
    await sidebar.getByRole("button", { name: "Saved", exact: true }).click()
    await expect(page.locator(".lq-reading-book")).toHaveCount(2)
    await page.setViewportSize({ width: 390, height: 844 })
    await expect(sidebar).not.toBeVisible()
    const mobile = page.getByRole("navigation", { name: "Primary" })
    await expect(mobile.getByRole("button", { name: "Saved", exact: true })).toHaveAttribute("aria-current", "page")
    await mobile.getByRole("button", { name: "Reading", exact: true }).click()
    await page.setViewportSize({ width: 1280, height: 720 })
    await expect(sidebar.getByRole("button", { name: "Reading", exact: true })).toHaveAttribute("aria-current", "true")
    await expect(page.getByRole("heading", { name: "In progress", exact: true })).toBeVisible()
  })
}

test("desktop sidebar stays open on scroll and collapses only manually @browser-matrix", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.goto(story())
  const surface = page.locator(".lq-adaptive-navigation-surface")
  const primary = page.getByRole("navigation", { name: "Library sidebar" })
  await expect(primary).toBeVisible()
  const controls = page.locator(".lq-adaptive-sidebar-controls")
  const label = controls.locator(".lq-text")
  await expect(label).toHaveText("Library")
  const row = await controls.boundingBox()
  const panel = await primary.boundingBox()
  expect(row).not.toBeNull()
  expect(panel).not.toBeNull()
  if (row && panel) expect(panel.y).toBeGreaterThanOrEqual(row.y + row.height)
  await page.getByRole("main").evaluate((node) => {
    node.scrollTop = 4
  })
  await expect(page.locator(".lq-adaptive-app")).toHaveAttribute("data-sidebar-hidden", "false")
  await expect(primary).toBeVisible()
  await page.getByRole("button", { name: "Hide sidebar" }).click()
  await expect(surface).not.toBeVisible()
  await expect(primary).not.toBeVisible()
  await expect(label).toHaveCount(0)
  const toggle = page.getByRole("button", { name: "Show sidebar" })
  const stack = await page.locator(".lq-adaptive-navigation-stack").boundingBox()
  const toggleSize = await toggle.evaluate((node) => {
    if (!(node instanceof HTMLElement)) throw new Error("Expected an HTML toggle button")
    return { width: node.offsetWidth, height: node.offsetHeight }
  })
  expect(stack?.width).toBe(toggleSize.width)
  expect(stack?.height).toBe(toggleSize.height)
  await expect(page.getByRole("contentinfo", { name: "Bottom bar" })).not.toBeVisible()
  await expect(page.locator(".lq-adaptive-toolbar")).toHaveCSS(
    "transition-property",
    "inset-inline-start, transform, opacity",
  )
  await expect(page.locator(".lq-adaptive-toolbar")).toHaveCSS("transition-duration", "0.25s, 0.25s, 0.25s")
  await expect.poll(() => page.locator(".lq-adaptive-toolbar").evaluate((node) => node.getAnimations().length)).toBe(0)
  await expect(page.locator(".lq-adaptive-navigation-stack .lq-glass-morph-material")).toHaveCount(0)
  await page.getByRole("button", { name: "Show sidebar" }).click()
  await expect(primary).toBeVisible()
  await expect(label).toHaveText("Library")
  await page.getByRole("button", { name: "Hide sidebar" }).focus()
  await page.keyboard.press("Enter")
  await expect(primary).not.toBeVisible()
  await expect(page.getByRole("button", { name: "Show sidebar" })).toBeFocused()
  await page.goto(story("always-visible"))
  await page.getByRole("main").evaluate((node) => {
    node.scrollTop = 100
  })
  await expect(primary).toBeVisible()
  await expect(page.locator(".lq-adaptive-app")).toHaveAttribute("data-sidebar-hidden", "false")
})

for (const variant of ["adaptive", "immersive", "always-visible"]) {
  test(`${variant} restores navigation at the bottom after desktop collapse and resize @browser-matrix`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 720 })
    await page.goto(story(variant))
    await page.getByRole("button", { name: "Hide sidebar" }).click()
    await expect(page.locator(".lq-adaptive-navigation-surface")).not.toBeVisible()
    await page.setViewportSize({ width: 390, height: 844 })
    const mobile = page.getByRole("navigation", { name: "Primary" })
    await expect(mobile).toBeVisible()
    await expect(page.locator(".lq-adaptive-app")).toHaveAttribute("data-scroll-layout", "compact")
    await page.getByRole("main").focus()
    await page.getByRole("main").evaluate((node) => {
      node.scrollTop = 460
    })
    if (variant === "adaptive") await expect(page.getByRole("button", { name: "Expand navigation" })).toBeVisible()
    await page.getByRole("main").evaluate((node) => {
      node.scrollTop = node.scrollHeight
    })
    await expect(page.locator(".lq-adaptive-app")).toHaveAttribute("data-collapsed", "false")
    if (variant === "adaptive") await page.getByRole("button", { name: "Expand navigation" }).click()
    await expect(mobile).toBeInViewport()
    await mobile.getByRole("button", { name: "Saved", exact: true }).click()
    await expect(page.locator(".lq-reading-book")).toHaveCount(2)
    await page.setViewportSize({ width: 1280, height: 720 })
    await expect(page.locator(".lq-adaptive-navigation-surface")).not.toBeVisible()
    await page.getByRole("button", { name: "Show sidebar" }).click()
    await expect(
      page.getByRole("navigation", { name: "Library sidebar" }).getByRole("button", { name: "Saved", exact: true }),
    ).toHaveAttribute("aria-current", "true")
  })
}

test("desktop sidebar title is optional @browser-matrix", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.goto(story("without-sidebar-title"))
  await expect(page.locator(".lq-adaptive-sidebar-controls .lq-text")).toHaveCount(0)
  await page.getByRole("button", { name: "Hide sidebar" }).click()
  await expect(page.getByRole("navigation", { name: "Library sidebar" })).not.toBeVisible()
  await page.getByRole("button", { name: "Show sidebar" }).click()
  await expect(page.getByRole("navigation", { name: "Library sidebar" })).toBeVisible()
})

test("mobile fills the viewport, minimizes navigation, and preserves reading state on desktop @safari", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(story())
  const app = page.locator(".lq-adaptive-app")
  const main = page.getByRole("main")
  await expect(page.getByRole("heading", { name: "Your collection" })).toBeVisible()
  const bounds = await app.boundingBox()
  if (!bounds) throw new Error("Adaptive app must have visible bounds")
  expect(bounds).toMatchObject({ x: 0, y: 0, width: 390 })
  // WebKit rounds dynamic viewport units to fractional layout pixels.
  expect(Math.abs(bounds.height - 844)).toBeLessThan(1)
  expect(await main.evaluate((node) => node.scrollWidth <= node.clientWidth)).toBe(true)
  await main.hover()
  await page.mouse.wheel(0, 460)
  await expect.poll(() => main.evaluate((node) => node.scrollTop)).toBeGreaterThan(48)
  await expect(app).toHaveAttribute("data-collapsed", "false")
  await expect(app).toHaveAttribute("data-scroll-state", "minimized")
  await expect(page.getByRole("button", { name: "Expand navigation" })).toBeVisible()
  await page.mouse.wheel(0, -100)
  await expect(app).toHaveAttribute("data-collapsed", "false")
  await main.focus()
  await main.hover()
  await page.mouse.wheel(0, 180)
  await expect(app).toHaveAttribute("data-collapsed", "false")
  await page.mouse.wheel(0, -100)
  await expect(app).toHaveAttribute("data-collapsed", "false")
  await main.evaluate((node) => {
    node.scrollTop = 0
  })
  await expect(page.locator('[data-morph-animating="true"]')).toHaveCount(0)
  await page.screenshot({ path: test.info().outputPath("mobile.png") })
  await page.getByRole("button", { name: "Read The art of noticing by Elena Rivers" }).click()
  await expect(page.getByRole("heading", { name: "The art of noticing", exact: true })).toBeVisible()
  await page.setViewportSize({ width: 1440, height: 1000 })
  await expect(page.getByRole("heading", { name: "The art of noticing", exact: true })).toBeVisible()
  await expect(page.getByRole("button", { name: "Hide sidebar" })).toBeVisible()
  await page.getByRole("button", { name: "Back to library" }).click()
  await expect(page.locator('[data-morph-animating="true"]')).toHaveCount(0)
  await page.screenshot({ path: test.info().outputPath("desktop.png") })
  await page.getByRole("button", { name: "Hide sidebar" }).click()
  await expect(page.getByRole("navigation", { name: "Library sidebar" })).not.toBeVisible()
  await page.getByRole("button", { name: "Show sidebar" }).click()
  await expect(page.getByRole("navigation", { name: "Library sidebar" })).toBeVisible()
})

test("search and saved destinations work", async ({ page }) => {
  // Keep this data-flow test independent of focus-induced scrolling and auto-collapse.
  await page.goto(story("always-visible"))
  await page.getByRole("button", { name: "Search books" }).click()
  const search = page.getByRole("searchbox", { name: "Search library" })
  await expect(search).toBeFocused()
  await search.fill("noticing")
  await expect(page.locator(".lq-reading-book")).toHaveCount(1)
  await page.getByRole("button", { name: "Read The art of noticing by Elena Rivers" }).click()
  await page.getByRole("button", { name: "Save book", exact: true }).click()
  await page.getByRole("button", { name: "Saved", exact: true }).click()
  await expect(page.locator(".lq-reading-book")).toHaveCount(3)
})

test("pinned stays visible and immersive controls recover on keyboard focus @safari", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 })
  await page.goto(story("always-visible"))
  await page.getByRole("main").hover()
  await page.mouse.wheel(0, 400)
  await expect(page.locator(".lq-adaptive-app")).toHaveAttribute("data-collapsed", "false")
  await page.goto(story("immersive"))
  await page.getByRole("main").hover()
  await page.mouse.wheel(0, 400)
  await expect(page.locator(".lq-adaptive-app")).toHaveAttribute("data-collapsed", "true")
  // Hidden bars are inert. Keyboard traversal restores them before focus enters.
  await page.getByRole("main").focus()
  await page.keyboard.press("Tab")
  await expect(page.locator(".lq-adaptive-app")).toHaveAttribute("data-collapsed", "false")
  await expect(page.getByRole("button", { name: "Search books" })).toBeInViewport()
})

test("small screens, dark theme, and reduced motion retain usable layout @safari", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce", colorScheme: "dark" })
  await page.setViewportSize({ width: 320, height: 568 })
  await page.goto(`${story()}&globals=labTheme:dark`)
  await expect(page.getByRole("heading", { name: "Your collection" })).toBeVisible()
  expect(await page.getByRole("main").evaluate((node) => node.scrollWidth <= node.clientWidth)).toBe(true)
  await expect(page.locator(".lq-adaptive-toolbar")).toHaveCSS("transition-duration", "0s")
  await page.screenshot({ path: test.info().outputPath("mobile-dark.png") })
})
