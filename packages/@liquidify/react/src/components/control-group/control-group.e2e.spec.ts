import { expect, test } from "@playwright/test"
import { LIQUID_COLORS } from "../../liquid-component-props"
import { runAxeWithHigPolicy } from "../../test-utils/axe"
import { expectForcedColorsFocusRing } from "../../test-utils/forced-colors"

const STORY = "/iframe.html?id=controls-controlgroup--default&viewMode=story"

test.describe("ControlGroup", { tag: "@browser-matrix" }, () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(STORY)
    await expect(page.getByRole("group", { name: "History", exact: true })).toBeVisible()
  })

  test("pressed and focused: independent mouse and keyboard actions", async ({ page, browserName }) => {
    const group = page.getByRole("group", { name: "History", exact: true })
    const undo = group.getByRole("button", { name: "Undo" })
    const redo = group.getByRole("button", { name: "Redo" })
    await undo.click()
    await expect(page.getByText("Last action: Undo")).toBeVisible()
    // Safari intentionally does not focus buttons on pointer click. Establish
    // keyboard focus before testing the group's native Tab order.
    await undo.focus()
    await page.keyboard.press(browserName === "webkit" ? "Alt+Tab" : "Tab")
    await expect(redo).toBeFocused()
    await page.keyboard.press("Space")
    await expect(page.getByText("Last action: Redo")).toBeVisible()
    await page.keyboard.press(browserName === "webkit" ? "Alt+Shift+Tab" : "Shift+Tab")
    await expect(undo).toBeFocused()
    await page.keyboard.press("Enter")
    await expect(page.getByText("Last action: Undo")).toBeVisible()
  })

  test("idle and hover: contiguous segments stay inside one stationary capsule", async ({ page }) => {
    const group = page.getByRole("group", { name: "History", exact: true })
    const surface = group.locator(".lq-control-group-surface")
    const buttons = group.getByRole("button")
    const before = await surface.boundingBox()
    await buttons.first().hover()
    expect(await surface.boundingBox()).toEqual(before)
    const geometry = await group.evaluate((root) =>
      Array.from(root.querySelectorAll("button"), (node) => {
        const r = node.getBoundingClientRect()
        const s = getComputedStyle(node)
        return { x: r.x, right: r.right, height: r.height, transform: s.transform, backdrop: s.backdropFilter }
      }),
    )
    const [first, second] = geometry
    if (!first || !second) throw new Error("Expected two action segments")
    expect(Math.abs(first.right - second.x)).toBeLessThan(1)
    expect(first.height).toBe(second.height)
    expect(first.transform).toBe("none")
    expect(first.backdrop).toBe("none")
    expect(second.backdrop).toBe("none")
  })

  test("disabled: all group actions are unavailable", async ({ page }) => {
    const group = page.getByRole("group", { name: "Disabled", exact: true })
    await expect(group).toHaveAttribute("data-disabled", "true")
    const buttons = group.getByRole("button")
    await expect(buttons.nth(0)).toBeDisabled()
    await expect(buttons.nth(1)).toBeDisabled()
    const partial = page.getByRole("group", { name: "Unavailable action" })
    await expect(partial).not.toHaveAttribute("data-disabled")
    await expect(partial.getByRole("button", { name: "Undo" })).toBeEnabled()
    await expect(partial.getByRole("button", { name: "Redo" })).toBeDisabled()
  })

  test("axe accessibility", async ({ page }) => {
    expect(await runAxeWithHigPolicy(page, ".lq-control-group")).toEqual([])
  })

  test("Icon composition has bounded glyphs and optional separators", async ({ page }) => {
    const icons = page.getByRole("group", { name: "Zoom", exact: true })
    const glyph = icons.locator(".lq-icon").first()
    await expect(glyph).toBeVisible()
    const bounds = await glyph.boundingBox()
    if (!bounds) throw new Error("Missing glyph bounds")
    expect(bounds.width).toBeGreaterThan(0)
    expect(bounds.width).toBeLessThan(30)
    const border = (node: Element) => getComputedStyle(node).borderInlineStartWidth
    expect(await icons.getByRole("button").nth(1).evaluate(border)).not.toBe("0px")
    expect(await page.getByRole("group", { name: "Clipboard" }).getByRole("button").nth(1).evaluate(border)).toBe("0px")
  })

  test("prominent enlarges the shared pill and respects reduced motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" })
    const group = page.getByRole("group", { name: "Prominent actions", exact: true })
    const surface = group.locator(".lq-control-group-surface")
    const action = group.getByRole("button", { name: "Add" })
    await action.hover()
    await expect.poll(() => surface.evaluate((node) => getComputedStyle(node).transform)).not.toBe("none")
    await expect.poll(() => action.evaluate((node) => getComputedStyle(node).transform)).toBe("none")
    await action.click()
    await expect(surface).toHaveAttribute("data-pop", "")
    const colors = await action.evaluate((node) => ({
      text: getComputedStyle(node).color,
      icon: getComputedStyle(node.querySelector("svg") as Element).color,
    }))
    expect(colors.icon).toBe(colors.text)
    await page.emulateMedia({ reducedMotion: "reduce" })
    await expect.poll(() => surface.evaluate((node) => getComputedStyle(node).animationName)).toBe("none")
    await expect.poll(() => surface.evaluate((node) => getComputedStyle(node).transform)).toBe("none")
  })

  for (const platform of ["macos", "ios", "ipados"]) {
    for (const width of [640, 768, 1024, 1280, 1536]) {
      test(`geometry ${platform} at ${width}`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 })
        await expect(async () => {
          await page.evaluate((value) => {
            document.documentElement.dataset.platform = value
          }, platform)
          await expect(page.locator("html")).toHaveAttribute("data-platform", platform)
        }).toPass()
        await expect(page.locator("html")).toHaveAttribute("data-platform", platform)
        const group = page.getByRole("group", { name: "History", exact: true })
        const surface = group.locator(".lq-control-group-surface")
        await expect(surface).toBeVisible()
        const bounds = await surface.boundingBox()
        if (!bounds) throw new Error("Missing capsule bounds")
        expect(bounds.x).toBeGreaterThanOrEqual(0)
        expect(bounds.x + bounds.width).toBeLessThanOrEqual(width)
        await expect(group.getByRole("button")).toHaveCount(2)
      })
    }
  }

  test("forced colors preserves individual focus rings", async ({ page }) => {
    const group = page.getByRole("group", { name: "History", exact: true })
    await expectForcedColorsFocusRing(page, group.getByRole("button", { name: "Undo" }))
    await expectForcedColorsFocusRing(page, group.getByRole("button", { name: "Redo" }))
  })

  for (const scheme of ["light", "dark"] as const) {
    test(`tint palette preserves focused and pressed outlines in ${scheme}`, async ({ page }) => {
      await page.goto(`${STORY}&globals=labTheme:${scheme}`)
      await page.emulateMedia({ reducedMotion: "reduce" })
      for (const tint of LIQUID_COLORS) {
        const group = page.getByRole("group", { name: `${tint} actions`, exact: true })
        const fill = await group
          .locator(".lq-control-group-surface")
          .evaluate((node) => getComputedStyle(node).backgroundColor)
        for (const button of await group.getByRole("button").all()) {
          await button.focus()
          await expect(button).toHaveCSS("outline-style", "solid")
          await expect(button).toHaveCSS("outline-color", fill)
          await page.keyboard.down("Space")
          await expect(button).toHaveCSS("outline-color", fill)
          await page.keyboard.up("Space")
        }
      }
    })

    test(`disabled material matches Button in ${scheme}`, async ({ page }) => {
      await page.goto(`${STORY}&globals=labTheme:${scheme}`)
      const reference = page.getByRole("button", { name: "Disabled Button reference" })
      const expected = await reference.evaluate((node) => {
        const style = getComputedStyle(node)
        return { opacity: style.opacity, fill: style.backgroundColor, color: style.color }
      })
      const group = page.getByRole("group", { name: "Prominent disabled", exact: true })
      await expect(group.locator(".lq-control-group-surface")).toHaveCSS("opacity", expected.opacity)
      await expect(group.locator(".lq-control-group-surface")).toHaveCSS("background-color", expected.fill)
      for (const button of await group.getByRole("button").all()) {
        await expect(button).toHaveCSS("opacity", "1")
        await expect(button).toHaveCSS("color", expected.color)
      }
    })
  }

  for (const scheme of ["light", "dark"] as const) {
    test(`screenshot ${scheme}`, { tag: "@visual" }, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme, reducedMotion: "reduce" })
      await page.setViewportSize({ width: 390, height: 844 })
      await page.goto(`${STORY}&globals=labTheme:${scheme}`)
      await expect(page.getByRole("group", { name: "History", exact: true })).toHaveScreenshot(
        `control-group-${scheme}.png`,
        { maxDiffPixelRatio: 0.002, maxDiffPixels: 50 },
      )
      await expect(page.getByRole("group", { name: "Prominent actions", exact: true })).toHaveScreenshot(
        `control-group-prominent-${scheme}.png`,
        { maxDiffPixelRatio: 0.002, maxDiffPixels: 50 },
      )
      await expect(page.getByRole("group", { name: "Prominent disabled", exact: true })).toHaveScreenshot(
        `control-group-disabled-${scheme}.png`,
        { maxDiffPixelRatio: 0.002, maxDiffPixels: 50 },
      )
      const focusedGroup = page.getByRole("group", { name: "indigo actions", exact: true })
      await focusedGroup.scrollIntoViewIfNeeded()
      await focusedGroup.getByRole("button").first().focus()
      const bounds = await focusedGroup.boundingBox()
      if (!bounds) throw new Error("Missing focused group bounds")
      // Include the outside outline and its offset in the visual baseline.
      await expect(page).toHaveScreenshot(`control-group-focused-${scheme}.png`, {
        clip: { x: bounds.x - 6, y: bounds.y - 6, width: bounds.width + 12, height: bounds.height + 12 },
        maxDiffPixelRatio: 0.002,
        maxDiffPixels: 50,
      })
    })
  }
})

test.describe("ControlGroup narrow placement", { tag: "@browser-matrix" }, () => {
  for (const scheme of ["light", "dark"] as const) {
    for (const direction of ["ltr", "rtl"] as const) {
      test(`narrow placement keeps four actions reachable in ${scheme} ${direction}`, async ({ page, browserName }) => {
        await page.emulateMedia({ colorScheme: scheme, reducedMotion: "reduce" })
        await page.goto(
          `/iframe.html?id=controls-controlgroup--narrow-placement&viewMode=story&globals=labTheme:${scheme}`,
        )
        await page.evaluate((dir) => {
          document.documentElement.dir = dir
        }, direction)
        const history = page.getByRole("group", { name: "History", exact: true })
        const clipboard = page.getByRole("group", { name: "Clipboard", exact: true })
        await expect(history).toBeVisible()
        await expect(clipboard).toBeVisible()
        for (const width of [320, 1280]) {
          await page.setViewportSize({ width, height: 900 })
          const boxes = await page.locator(".lq-control-group-surface").evaluateAll((nodes) =>
            nodes.map((node) => {
              const rect = node.getBoundingClientRect()
              return { x: rect.x, right: rect.right, y: rect.y }
            }),
          )
          expect(boxes).toHaveLength(2)
          for (const box of boxes) {
            expect(box.x).toBeGreaterThanOrEqual(0)
            expect(box.right).toBeLessThanOrEqual(width)
          }
          expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
          if (width === 320) expect(boxes[1]?.y).toBeGreaterThan(boxes[0]?.y ?? 0)
          else expect(boxes[1]?.y).toBe(boxes[0]?.y)

          await history.getByRole("button", { name: "Undo", exact: true }).focus()
          for (const name of ["Undo", "Redo", "Copy", "Paste"]) {
            const action = page.getByRole("button", { name, exact: true })
            await expect(action).toBeFocused()
            await expect(action).toBeInViewport()
            await expect(action).toHaveCSS("outline-style", "solid")
            await page.keyboard.press("Enter")
            await expect(page.getByText(`Last action: ${name}`, { exact: true })).toBeVisible()
            if (name !== "Paste") await page.keyboard.press(browserName === "webkit" ? "Alt+Tab" : "Tab")
          }
        }
      })
    }
  }
})
