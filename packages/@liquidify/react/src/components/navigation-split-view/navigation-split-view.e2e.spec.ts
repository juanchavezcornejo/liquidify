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
  const top = page.getByRole("group", { name: "Top actions", exact: true })
  const bottom = page.getByRole("group", { name: "Bottom actions", exact: true })
  const expandTop = top.getByRole("button", { name: "Expand actions", exact: true })
  await expandTop.click()
  await bottom.getByRole("button", { name: "Expand actions", exact: true }).click()
  await expect(top.getByRole("button", { name: "Close actions", exact: true })).toBeVisible()
  await top.getByRole("button", { name: "Count 0" }).click()
  await expect(top.getByRole("button", { name: "Count 1" })).toBeVisible()
  await top.getByRole("button", { name: "Done" }).focus()
  await top.getByRole("button", { name: "Done" }).click()
  await expect(expandTop).toBeFocused()
  await expect(bottom.getByRole("button", { name: "Close actions", exact: true })).toBeVisible()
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

// A pairwise matrix covers each visibility, presence, width, presentation, bar and column policy.
for (const columns of [2, 3]) {
  for (const value of ["automatic", "all", "doubleColumn", "detailOnly"]) {
    for (const presence of ["visible", "disabled", "absent"] as const) {
      test(`logical split geometry: ${columns}, ${value}, ${presence} @browser-matrix`, async ({ page }) => {
        await page.emulateMedia({ reducedMotion: "reduce" })
        const index =
          ["automatic", "all", "doubleColumn", "detailOnly"].indexOf(value) +
          ["visible", "disabled", "absent"].indexOf(presence)
        const width = required((["compact", "regular", "wide"] as const)[index % 3])
        const presentation = index % 2 ? "overlay" : "inset"
        const bars = index % 2 === 0
        for (const enlarged of [false, true]) {
          await page.setViewportSize({ width: enlarged ? 2880 : 1440, height: enlarged ? 1800 : 900 })
          const results = []
          for (const dir of ["ltr", "rtl"]) {
            const args = [
              `value:${value}`,
              `dir:${dir}`,
              `sidebarWidth:${width}`,
              `contentWidth:${width}`,
              `sidebarPresentation:${presentation}`,
            ]
            if (columns === 2) args.push("content:!null")
            if (presence === "disabled") args.push("showSidebar:false")
            if (presence === "absent") args.push("sidebar:!null", "showSidebar:!undefined")
            if (!bars) args.push("topBar:!null", "bottomBar:!null")
            await page.goto(
              `/iframe.html?id=controls-navigationsplitview--geometry&viewMode=story&args=${args.join(";")}`,
            )
            const root = page.locator(".lq-adaptive-app")
            await expect(root).toHaveAttribute("dir", dir)
            if (enlarged) await page.addStyleTag({ content: "html { font-size: 200% !important; }" })
            await expect(root).toHaveAttribute("data-scroll-layout", "wide")
            await expect(root).toHaveAttribute("data-columns", String(columns))
            await expect(root).toHaveAttribute("data-sidebar-enabled", String(presence === "visible"))
            const geometry = await root.evaluate((element) => {
              const box = (selector: string) => {
                const node = element.querySelector<HTMLElement>(selector)
                if (!node || getComputedStyle(node).display === "none") return null
                const rect = node.getBoundingClientRect()
                return { left: rect.left, right: rect.right, width: rect.width }
              }
              const rect = element.getBoundingClientRect()
              const detail = box(":scope > .lq-adaptive-content")
              if (!detail) throw new Error("Missing detail region")
              return {
                root: { left: rect.left, right: rect.right, width: rect.width },
                detail,
                middle: box(":scope > .lq-navigation-split-content"),
                sidebar: box(".lq-adaptive-navigation-surface"),
                top: box(":scope > .lq-adaptive-toolbar"),
                bottom: box(":scope > .lq-adaptive-navigation"),
                hidden: element.getAttribute("data-sidebar-hidden") === "true",
                overflow: element.scrollWidth > element.clientWidth + 1,
                scale: parseFloat(getComputedStyle(document.documentElement).fontSize) / 16,
              }
            })
            const start = (box: { left: number; right: number }) =>
              dir === "ltr" ? box.left - geometry.root.left : geometry.root.right - box.right
            const sidebarWidth = { compact: 200, regular: 240, wide: 320 }[width] * geometry.scale
            const middleWidth = { compact: 240, regular: 280, wide: 360 }[width] * geometry.scale
            const visibleSidebar = presence === "visible" && !geometry.hidden
            const middleVisible = columns === 3 && value !== "detailOnly"
            const allocatedSidebar = visibleSidebar ? sidebarWidth : 0
            const detailStart =
              columns === 3
                ? allocatedSidebar + (middleVisible ? middleWidth : 0)
                : presentation === "overlay"
                  ? 0
                  : allocatedSidebar
            expect(geometry.overflow).toBe(false)
            expect(start(geometry.detail)).toBeCloseTo(detailStart, 0)
            expect(geometry.detail.width).toBeCloseTo(geometry.root.width - detailStart, 0)
            expect(geometry.detail.width).toBeGreaterThan(0)
            if (middleVisible) {
              expect(geometry.middle).not.toBeNull()
              expect(start(required(geometry.middle))).toBeCloseTo(allocatedSidebar, 0)
              expect(required(geometry.middle).width).toBeCloseTo(middleWidth, 0)
            } else expect(geometry.middle).toBeNull()
            if (visibleSidebar) {
              expect(geometry.sidebar).not.toBeNull()
              expect(start(required(geometry.sidebar))).toBeCloseTo(16 * geometry.scale, 0)
            }
            if (bars && columns === 3) {
              expect(start(required(geometry.top))).toBeCloseTo(detailStart, 0)
              expect(start(required(geometry.bottom))).toBeCloseTo(detailStart, 0)
              expect(required(geometry.top).width).toBeCloseTo(geometry.detail.width, 0)
              expect(required(geometry.bottom).width).toBeCloseTo(geometry.detail.width, 0)
            }
            results.push(geometry)
          }
          expect(required(results[0]).detail.width).toBeCloseTo(required(results[1]).detail.width, 0)
        }
      })
    }
  }
}

test("caller inert survives wide/compact/sidebar transitions and excludes keyboard focus @browser-matrix", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto("/iframe.html?id=controls-navigationsplitview--caller-inert&viewMode=story")
  const primary = page.locator(".lq-adaptive-primary")
  const sidebar = page.getByText("Sidebar action", { exact: true })
  await expect(primary).toHaveAttribute("inert", "")
  await sidebar.evaluate((node) => (node.closest("button") as HTMLButtonElement).focus())
  await expect(page.getByRole("button", { name: "Sidebar action", includeHidden: true })).not.toBeFocused()
  await page.setViewportSize({ width: 390, height: 844 })
  await expect(page.locator(".lq-adaptive-app")).toHaveAttribute("data-compact-column", "sidebar")
  await expect(primary).toHaveAttribute("inert", "")
  await page.goto("/iframe.html?id=controls-navigationsplitview--geometry&viewMode=story&args=value:detailOnly")
  await expect(primary).not.toHaveAttribute("inert", "")
  await page.getByRole("button", { name: "Sidebar action" }).focus()
  await expect(page.getByRole("button", { name: "Sidebar action" })).toBeFocused()
  await page.setViewportSize({ width: 1440, height: 900 })
  await expect(primary).toHaveAttribute("inert", "")
  await page.setViewportSize({ width: 390, height: 844 })
  await expect(primary).not.toHaveAttribute("inert", "")
})

test("compact restore action uses caller translation without changing visible label (L-010) @browser-matrix", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto("/iframe.html?id=controls-navigationsplitview--localized-navigation&viewMode=story")
  const trigger = page.getByRole("button", { name: "Mostrar navegación" })
  await expect(trigger).toHaveText("Menú")
  await trigger.click()
  await expect(page.locator(".lq-adaptive-app")).toHaveAttribute("data-bottom-state", "expanded")
  await expect(page.getByRole("button", { name: "Inicio" })).toBeVisible()
})

test("nested split owns its sidebar reservation when an ancestor changes visibility (L-013) @browser-matrix", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/iframe.html?id=controls-navigationsplitview--nested-shell-probe&viewMode=story")
  const outer = page.getByTestId("outer-shell")
  const inner = page.getByTestId("inner-shell")
  await expect(inner).toHaveAttribute("data-scroll-layout", "wide")
  await expect(inner).toHaveAttribute("data-sidebar-hidden", "false")
  const measure = () =>
    inner.evaluate((node) => {
      const root = node.getBoundingClientRect()
      const detail = node.querySelector(":scope > .lq-adaptive-content")?.getBoundingClientRect()
      const top = node.querySelector(":scope > .lq-adaptive-toolbar")?.getBoundingClientRect()
      if (!detail || !top) throw new Error("Missing inner owned regions")
      return { detailStart: detail.left - root.left, topStart: top.left - root.left }
    })
  const before = await measure()
  expect(before.detailStart).toBeGreaterThan(0)
  await page.getByRole("button", { name: "Toggle outer sidebar" }).click()
  await expect(outer).toHaveAttribute("data-sidebar-hidden", "true")
  await expect(inner).toHaveAttribute("data-scroll-layout", "wide")
  await expect(inner).toHaveAttribute("data-sidebar-hidden", "false")
  const after = await measure()
  expect(after.detailStart).toBeCloseTo(before.detailStart, 0)
  expect(after.topStart).toBeCloseTo(before.topStart, 0)
})
