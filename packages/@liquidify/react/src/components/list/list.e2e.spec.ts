import { expect, test } from "@playwright/test"
import { runAxeWithHigPolicy } from "../../test-utils/axe"
import { expectForcedColorsFocusRing } from "../../test-utils/forced-colors"

const story = "/iframe.html?id=controls-list--default&viewMode=story"

test("forced-colors preserves action and selection focus", { tag: "@browser-matrix" }, async ({ page }) => {
  await page.goto(story)
  await expectForcedColorsFocusRing(page, page.getByRole("button", { name: /^Appearance/ }))
  await expectForcedColorsFocusRing(page, page.getByRole("radio", { name: "System", exact: true }), ".lq-list-control")
})

test("focus follows the outer corners of grouped rows", { tag: "@browser-matrix" }, async ({ page }) => {
  await page.goto(story)
  const system = page.getByRole("radio", { name: "System", exact: true })
  await system.focus()
  for (const name of ["System", "Light", "Dark"]) {
    if (name !== "System") await page.keyboard.press("ArrowDown")
    const radio = page.getByRole("radio", { name, exact: true })
    await expect(radio).toBeFocused()
    const corners = await radio.evaluate((input) => {
      const surface = input.closest(".lq-list-rows")
      const control = input.closest(".lq-list-control")
      if (!surface || !control) throw new Error("Missing list surface or row")
      const group = getComputedStyle(surface)
      const row = getComputedStyle(control)
      return {
        outline: row.outlineStyle,
        group: group.borderTopLeftRadius,
        top: [row.borderTopLeftRadius, row.borderTopRightRadius],
        bottom: [row.borderBottomLeftRadius, row.borderBottomRightRadius],
      }
    })
    expect(corners.outline).toBe("solid")
    if (name === "System") expect(corners.top).toEqual([corners.group, corners.group])
    if (name === "Dark") expect(corners.bottom).toEqual([corners.group, corners.group])
    if (name === "Light") expect(corners.top).toEqual(corners.bottom)
  }
})

for (const state of ["disabled", "focused"] as const) {
  test(`list ${state} rows @visual`, async ({ page }) => {
    await page.setViewportSize({ width: 640, height: 900 })
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.goto(story)
    const list = page.getByRole("group", { name: "Settings", exact: true })
    await expect(list.getByRole("button", { name: "Unavailable" })).toBeDisabled()
    if (state === "focused") await list.getByRole("button", { name: /^Appearance/ }).focus()
    await expect(list).toHaveScreenshot(`list-${state}.png`, { maxDiffPixelRatio: 0.002, maxDiffPixels: 50 })
  })
}

test("native radio keyboard selection and action activation", { tag: "@browser-matrix" }, async ({ page }) => {
  await page.goto(story)
  const system = page.getByRole("radio", { name: "System", exact: true })
  await system.focus()
  await page.keyboard.press("ArrowDown")
  await expect(page.getByRole("radio", { name: "Light", exact: true })).toBeChecked()
  await page.keyboard.press("ArrowDown")
  await expect(page.getByRole("radio", { name: "Dark", exact: true })).toBeChecked()
  await page.keyboard.press("ArrowUp")
  await page.keyboard.press("ArrowUp")
  await expect(system).toBeChecked()
  await page.getByRole("button", { name: /^Appearance/ }).focus()
  await page.keyboard.press("Enter")
  await expect(page.getByText("Appearance opened", { exact: true })).toBeVisible()
  await expect(page.getByRole("button", { name: "Unavailable" })).toBeDisabled()
  expect(await runAxeWithHigPolicy(page, ".lq-list")).toEqual([])
})

for (const theme of ["light", "dark"] as const) {
  for (const width of [320, 390, 640, 768, 1024, 1280, 1536]) {
    test(
      `grouped surface and row bounds at ${width}px in ${theme}`,
      { tag: "@browser-matrix" },
      async ({ page }, testInfo) => {
        await page.setViewportSize({ width, height: 1000 })
        await page.goto(`${story}&globals=labTheme:${theme}`)
        await expect(page.locator(".lq-list-rows").first()).toBeVisible()
        const geometry = await page.evaluate(() => {
          const box = document.querySelector(".lq-group-box")
          const surface = document.querySelector(".lq-list-rows")
          if (!box || !surface) throw new Error("Story surfaces missing")
          const boxStyle = getComputedStyle(box),
            surfaceStyle = getComputedStyle(surface)
          const rows = [...document.querySelectorAll<HTMLElement>(".lq-list-control")]
          const disclosure = document.querySelector(".lq-list-disclosure")
          const leading = document.querySelector(".lq-list-leading")
          const check = document.querySelector(".lq-list-checkmark[data-selected]")
          if (!disclosure || !leading || !check) throw new Error("List accessories missing")
          const glyphColor = (element: Element) => getComputedStyle(element.querySelector("svg") ?? element).color
          return {
            disclosure: glyphColor(disclosure),
            disclosureRole: getComputedStyle(disclosure).color,
            leading: glyphColor(leading),
            check: glyphColor(check),
            primary: getComputedStyle(document.querySelector(".lq-list-label .lq-text") ?? surface).color,
            surface: surfaceStyle.backgroundColor,
            groupBox: boxStyle.backgroundColor,
            radius: surfaceStyle.borderRadius,
            groupRadius: boxStyle.borderRadius,
            overflow: rows.some((row) => row.scrollWidth > row.clientWidth + 1),
            short: rows.some((row) => row.getBoundingClientRect().height < 44),
            escaped: rows.some((row) => {
              const rect = row.getBoundingClientRect(),
                style = getComputedStyle(row)
              return [...row.children]
                .filter((child) => child.tagName !== "INPUT")
                .some((child) => {
                  const bounds = child.getBoundingClientRect()
                  return (
                    bounds.left < rect.left + parseFloat(style.paddingLeft) - 1 ||
                    bounds.right > rect.right - parseFloat(style.paddingRight) + 1
                  )
                })
            }),
          }
        })
        expect(geometry.disclosure).toBe(geometry.disclosureRole)
        expect(geometry.disclosure).not.toBe(geometry.primary)
        expect(geometry.leading).toBe(geometry.check)
        expect(geometry.surface).toBe(geometry.groupBox)
        expect(geometry.radius).toBe(geometry.groupRadius)
        expect(geometry.overflow).toBe(false)
        expect(geometry.short).toBe(false)
        expect(geometry.escaped).toBe(false)
        if (width === 390) await page.screenshot({ path: testInfo.outputPath(`list-${theme}.png`), fullPage: true })
      },
    )
  }
}

test("disabled middle activation is canceled while enabled links keep native popup behavior @browser-matrix", async ({
  page,
  context,
}) => {
  await page.goto("/iframe.html?id=controls-list--navigation-links&viewMode=story")
  const disabled = page.getByRole("link", { name: "Disabled destination" })
  const enabled = page.getByRole("link", { name: "Enabled destination" })
  await expect(disabled).toHaveAttribute("aria-disabled", "true")
  await page.evaluate(() => {
    document.addEventListener("auxclick", (event) => {
      document.documentElement.dataset.auxPrevented = String(event.defaultPrevented)
    })
  })
  const bounds = await disabled.boundingBox()
  if (!bounds) throw new Error("Disabled native anchor is not visible")
  // Click hardware coordinates: Playwright correctly refuses its enabled-only locator action on aria-disabled links.
  await page.mouse.click(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2, { button: "middle" })
  await expect(page.locator("html")).toHaveAttribute("data-aux-prevented", "true")
  expect(context.pages()).toHaveLength(1)
  const popup = context.waitForEvent("page")
  await enabled.click({ button: "middle" })
  const opened = await popup
  await expect(page.locator("html")).toHaveAttribute("data-aux-prevented", "false")
  expect(context.pages()).toHaveLength(2)
  await opened.close()
})
