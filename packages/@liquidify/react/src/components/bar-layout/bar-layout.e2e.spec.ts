import { expect, test } from "@playwright/test"
import { expectForcedColorsFocusRing } from "../../test-utils/forced-colors"

test("BarLayout is usable through its public composition @browser-matrix", async ({ page }) => {
  await page.goto("/iframe.html?id=presentational-barlayout--default&viewMode=story")
  await expect(page.getByRole("searchbox").or(page.getByRole("textbox"))).toBeVisible()
})

test("composed controls retain forced-colors focus", async ({ page }) => {
  await page.goto("/iframe.html?id=presentational-barlayout--default&viewMode=story")
  await expectForcedColorsFocusRing(page, page.getByRole("button", { name: "Back", exact: true }))
})

for (const state of ["focused", "disabled"] as const) {
  test(`composed controls ${state} @visual`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.emulateMedia({ reducedMotion: "reduce", colorScheme: "light" })
    const variant = state === "disabled" ? "disabled-controls" : "default"
    await page.goto(`/iframe.html?id=presentational-barlayout--${variant}&viewMode=story`)
    const control = page.getByRole("button", { name: "Back", exact: true })
    if (state === "focused") {
      await page.keyboard.press("Tab")
      await control.focus()
      await expect(control).toBeFocused()
    } else {
      await expect(control).toBeDisabled()
    }
    await expect(page).toHaveScreenshot(`bar-layout-${state}.png`, { maxDiffPixelRatio: 0.002, maxDiffPixels: 50 })
  })
}

test("hidden preserves the edited child and native until-found semantics @browser-matrix", async ({ page }) => {
  await page.goto("/iframe.html?id=internal-barlayout-regressions--layout-regression&viewMode=story")
  const bar = page.locator("#bar-regression")
  const draft = page.getByRole("textbox", { name: "Retained draft" })
  await draft.fill("retained edit")
  const original = await draft.elementHandle()
  await page.getByRole("button", { name: "Toggle hidden", exact: true }).click()
  await expect(bar).toBeHidden()
  await page.getByRole("button", { name: "Toggle hidden", exact: true }).click()
  await expect(draft).toHaveValue("retained edit")
  expect(await draft.evaluate((node, previous) => node === previous, original)).toBe(true)
  // React's current HTMLAttributes types expose boolean hidden; exercise the
  // native DOM attribute without inventing a supported string-valued prop.
  await bar.evaluate((node) => node.setAttribute("hidden", "until-found"))
  expect(await bar.evaluate((node) => getComputedStyle(node).display)).toBe("grid")
})

test("shrinkable center reserves side controls across responsive permutations @browser-matrix", async ({ page }) => {
  test.setTimeout(90_000)
  await page.goto("/iframe.html?id=internal-barlayout-regressions--layout-regression&viewMode=story")
  for (const width of [320, 390, 1280]) {
    await page.setViewportSize({ width, height: 900 })
    for (const dir of ["ltr", "rtl"])
      for (const gap of ["compact", "regular", "spacious"])
        for (const grow of [false, true]) {
          await page.getByLabel("Direction", { exact: true }).selectOption(dir)
          await page.getByLabel("Gap", { exact: true }).selectOption(gap)
          await page.getByLabel("Grow center", { exact: true }).setChecked(grow)
          const bar = page.locator("#bar-regression")
          await expect(bar).toHaveAttribute("data-gap", gap)
          await expect
            .poll(
              () =>
                bar.evaluate((node) => {
                  const start = node.querySelector(".lq-bar-layout-start")
                  const end = node.querySelector(".lq-bar-layout-end")
                  const center = node.querySelector(".lq-bar-layout-center")?.getBoundingClientRect()
                  const back = node.querySelector("#bar-back")?.getBoundingClientRect()
                  const save = node.querySelector("#bar-save")?.getBoundingClientRect()
                  if (!start || !end || !center || !back || !save) return false
                  const root = node.getBoundingClientRect()
                  return (
                    start.clientWidth + 1 >= back.width &&
                    end.clientWidth + 1 >= save.width &&
                    back.right <= center.left + 1 &&
                    center.right <= save.left + 1 &&
                    Math.abs(center.left + center.width / 2 - root.left - root.width / 2) < 1
                  )
                }),
              { message: `${width}/${dir}/${gap}/grow=${grow}` },
            )
            .toBe(true)
          await page.locator("#bar-back").focus()
          await expect(page.getByRole("textbox", { name: "Retained draft" })).toBeVisible()
        }
  }
  await page.setViewportSize({ width: 320, height: 900 })
  await page.getByLabel("Allow center shrink", { exact: true }).uncheck()
  for (const grow of [false, true]) {
    await page.getByLabel("Grow center", { exact: true }).setChecked(grow)
    await expect(page.locator("#bar-regression")).toHaveAttribute("data-shrink", "false")
    expect(
      await page.locator(".lq-bar-layout-center").evaluate((node) => node.getBoundingClientRect().width),
    ).toBeGreaterThanOrEqual(240)
  }
})

test("fitting side controls stay out of scroll mode after focus leaves @browser-matrix", async ({ page }) => {
  await page.goto("/iframe.html?id=presentational-barlayout--default&viewMode=story")
  const side = page.locator(".lq-bar-layout-end")
  await expect(side).toHaveAttribute("data-overflow", "false")
  await page.getByRole("button", { name: "Done", exact: true }).click()
  await page.mouse.move(0, 0)
  await page.getByRole("textbox").or(page.getByRole("searchbox")).focus()
  await expect(side).toHaveCSS("overflow-x", "visible")
  await expect(side).toHaveCSS("overflow-y", "visible")
})

test("oversized side controls scroll without covering the center @browser-matrix", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 })
  await page.goto("/iframe.html?id=internal-barlayout-regressions--layout-regression&viewMode=story")
  await page.getByRole("button", { name: "Toggle long label" }).click()
  const side = page.locator("#bar-regression > .lq-bar-layout-start")
  await expect(side).toHaveAttribute("data-overflow", "true")
  await page.locator("#bar-back").focus()
  await expect.poll(() => side.evaluate((node) => getComputedStyle(node).overflowX)).toBe("auto")
  expect(
    await page.locator("#bar-draft").evaluate((node) => {
      const rect = node.getBoundingClientRect()
      return document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2) === node
    }),
  ).toBe(true)
  await page.setViewportSize({ width: 1280, height: 900 })
  await expect(side).toHaveAttribute("data-overflow", "false")
  await page.getByRole("button", { name: "Use mixed label" }).click()
  await page.getByRole("button", { name: "Toggle long label" }).click()
  await expect(page.locator("#bar-back")).toHaveText("عودة 123 Back")
})

test("slot updates retain draft and native submit ownership @browser-matrix", async ({ page }) => {
  await page.goto("/iframe.html?id=internal-barlayout-regressions--layout-regression&viewMode=story")
  const draft = page.getByRole("textbox", { name: "Retained draft" })
  await draft.fill("owned draft")
  await page.getByRole("button", { name: "Toggle side slots" }).click()
  await page.getByRole("button", { name: "Toggle side slots" }).click()
  await expect(draft).toHaveValue("owned draft")
  await page.getByRole("button", { name: "Save", exact: true }).click()
  await expect(page.locator("#bar-submissions")).toHaveText("1")
})

test("declared shell regions retain expansion and caller drafts @browser-matrix", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/iframe.html?id=internal-barlayout-regressions--shell-regions&viewMode=story")
  const draft = page.getByRole("textbox", { name: "Region draft" })
  await draft.fill("shell draft")
  await page.getByRole("button", { name: "Open actions", exact: true }).click()
  await expect(page.getByRole("button", { name: "Composed action", exact: true })).toBeVisible()
  expect(await page.locator(".lq-bar-layout-start").evaluate((node) => getComputedStyle(node).overflowX)).toBe(
    "visible",
  )
  await page.getByRole("button", { name: "Close actions", exact: true }).click()
  await page.getByRole("button", { name: "Restore tools", exact: true }).click()
  await expect(page.getByRole("button", { name: "Composed tool", exact: true })).toBeVisible()
  await page.getByRole("button", { name: "Toggle tools", exact: true }).click()
  await expect(page.getByRole("button", { name: "Restore tools", exact: true })).toBeVisible()
  await expect(draft).toHaveValue("shell draft")
})
