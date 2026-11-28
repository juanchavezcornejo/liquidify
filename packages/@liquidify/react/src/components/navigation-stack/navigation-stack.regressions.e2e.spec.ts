import { expect, test } from "@playwright/test"

const story = "/iframe.html?id=controls-navigationstack--ownership&viewMode=story"
const current = '[data-testid="outer-stack"] > .lq-navigation-stack-screens > [data-position="current"]'

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto(story)
})

test("nested stack uses outer heading and restores its invoker @browser-matrix", async ({ page }) => {
  const draft = page.getByLabel("Root draft", { exact: true })
  await draft.fill("retained root")
  const open = page.getByRole("button", { name: "Open outer", exact: true })
  await open.focus()
  await page.keyboard.press("Enter")
  await expect(page.locator(current).getByRole("heading", { name: "First", exact: true })).toBeFocused()
  await page.getByRole("button", { name: "Replace outer", exact: true }).click()
  await expect(page.getByRole("heading", { name: "Replacement", exact: true })).toBeFocused()
  await page.getByRole("button", { name: "Push next", exact: true }).click()
  await expect(page.getByRole("heading", { name: "Second", exact: true })).toBeFocused()
  await page.getByRole("button", { name: "Outer Back", exact: true }).click()
  await expect(page.getByRole("button", { name: "Push next", exact: true })).toBeFocused()
  await page.getByRole("button", { name: "Return to root", exact: true }).click()
  await expect(open).toBeFocused()
  await expect(draft).toHaveValue("retained root")
})

test("native hidden preserves mounted state and geometry @browser-matrix", async ({ page }) => {
  const stack = page.getByTestId("outer-stack")
  const draft = page.getByLabel("Root draft", { exact: true })
  await draft.fill("hidden draft")
  const handle = await draft.elementHandle()
  await page.getByRole("button", { name: "Toggle hidden", exact: true }).click()
  await expect(stack).toHaveCSS("display", "none")
  expect(
    await stack.evaluate((element) => ({
      width: element.getBoundingClientRect().width,
      height: element.getBoundingClientRect().height,
    })),
  ).toEqual({ width: 0, height: 0 })
  expect(await handle?.evaluate((element) => element.isConnected)).toBe(true)
  await page.getByRole("button", { name: "Toggle hidden", exact: true }).click()
  await expect(draft).toHaveValue("hidden draft")
  expect(await draft.evaluate((element, saved) => element === saved, handle)).toBe(true)
  await page.getByRole("button", { name: "Until found", exact: true }).click()
  await expect(stack).toHaveAttribute("hidden", "until-found")
  await expect(stack).toHaveCSS("display", "flex")
  const nativeVisibility = await page.evaluate(() => {
    const control = document.createElement("div")
    control.setAttribute("hidden", "until-found")
    control.textContent = "Native reveal control"
    document.body.append(control)
    const visibility = getComputedStyle(control).contentVisibility
    control.remove()
    return visibility
  })
  if (nativeVisibility === "hidden") {
    await expect(stack).toHaveCSS("content-visibility", "hidden")
    await page.evaluate(() => {
      window.location.hash = "regression-stack"
    })
    await expect(stack).not.toHaveAttribute("hidden")
    await expect(draft).toHaveValue("hidden draft")
  } else {
    test.info().annotations.push({
      type: "native-support",
      description: "Native control does not implement until-found content visibility; reveal-on-find is not asserted.",
    })
  }
})

test("RTL mirrors only the owned Back and screen transitions @browser-matrix", async ({ page }) => {
  const stack = page.getByTestId("outer-stack")
  await page.getByRole("button", { name: "Toggle direction", exact: true }).click()
  await page.getByRole("button", { name: "Open outer", exact: true }).click()
  const back = page.getByRole("button", { name: "Outer Back", exact: true })
  await expect(back.locator("svg")).toHaveCSS("transform", "matrix(-1, 0, 0, 1, 0, 0)")
  const previous = stack.locator(":scope > .lq-navigation-stack-screens > [data-position=previous]")
  expect(
    await previous.evaluate((element) => new DOMMatrixReadOnly(getComputedStyle(element).transform).m41),
  ).toBeGreaterThan(0)
  await page.getByRole("button", { name: "Toggle direction", exact: true }).click()
  await expect(back.locator("svg")).toHaveCSS("transform", "none")
  expect(
    await previous.evaluate((element) => new DOMMatrixReadOnly(getComputedStyle(element).transform).m41),
  ).toBeLessThan(0)
})

for (const theme of ["light", "dark"] as const) {
  for (const reducedMotion of ["reduce", "no-preference"] as const) {
    test(`nested LTR scope, focus and exit cleanup ${theme}/${reducedMotion} @browser-matrix`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: theme, reducedMotion })
      await page.goto(`${story}&globals=labTheme:${theme}`)
      await page.getByRole("button", { name: "Toggle direction", exact: true }).click()
      await page.getByRole("button", { name: "Open outer", exact: true }).click()
      await expect(page.getByRole("heading", { name: "First", exact: true })).toBeFocused()
      const inner = page.locator(current).getByTestId("inner-stack")
      await inner.evaluate((element) => element.setAttribute("dir", "ltr"))
      await inner.getByRole("button", { name: "Open inner", exact: true }).click()
      await expect(inner.getByRole("heading", { name: "Inner detail", exact: true })).toBeFocused()
      await expect(inner.getByRole("button", { name: "Inner Back", exact: true }).locator("svg")).toHaveCSS(
        "transform",
        "none",
      )
      await expect(page.getByRole("button", { name: "Outer Back", exact: true }).locator("svg")).toHaveCSS(
        "transform",
        "matrix(-1, 0, 0, 1, 0, 0)",
      )
      await page.getByRole("button", { name: "Outer Back", exact: true }).click()
      await expect(page.getByRole("button", { name: "Open outer", exact: true })).toBeFocused()
      await expect(
        page.getByTestId("outer-stack").locator(":scope > .lq-navigation-stack-screens > .lq-navigation-stack-screen"),
      ).toHaveCount(1)
    })
  }
}

test("controlled rejection and external restoration retain focus ownership @browser-matrix", async ({ page }) => {
  await page.getByRole("button", { name: "Toggle rejection", exact: true }).click()
  await page.getByRole("button", { name: "Open outer", exact: true }).click()
  await expect(page.getByRole("heading", { name: "Outer root", exact: true })).toBeVisible()
  await expect(page.getByRole("heading", { name: "First", exact: true })).toHaveCount(0)
  await page.getByRole("button", { name: "Restore outer", exact: true }).click()
  await expect(page.getByRole("heading", { name: "Restored", exact: true })).toBeFocused()
})
