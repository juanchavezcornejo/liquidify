import { expect, type Locator, type Page, test } from "@playwright/test"

const STORY = "/iframe.html?id=internal-picker-wheel-regressions--default&viewMode=story"
const wheel = (page: Page) => page.getByRole("listbox", { name: /Wheel choice|Choix roue/ })
async function scrollToGamma(page: Page) {
  await wheel(page).evaluate((el) => {
    const row = el.querySelectorAll<HTMLElement>('[role="option"]')[2]
    if (!row) throw new Error("Expected Gamma option")
    el.scrollTop +=
      row.getBoundingClientRect().top + row.clientHeight / 2 - (el.getBoundingClientRect().top + el.clientHeight / 2)
  })
}
async function centered(viewport: Locator, name: string) {
  await expect
    .poll(() =>
      viewport.evaluate((el, label) => {
        const row = [...el.querySelectorAll<HTMLElement>('[role="option"]')].find((node) => node.textContent === label)
        if (!row) return Number.POSITIVE_INFINITY
        const a = row.getBoundingClientRect(),
          b = el.getBoundingClientRect()
        return Math.abs(a.top + a.height / 2 - b.top - el.clientHeight / 2)
      }, name),
    )
    .toBeLessThan(2)
}
test.describe("Wheel regression", { tag: "@browser-matrix" }, () => {
  for (const reducedMotion of ["reduce", "no-preference"] as const) {
    test(`controlled rejection recenters and does not duplicate the request (${reducedMotion})`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion })
      await page.goto(STORY)
      await page.getByRole("checkbox", { name: "Accept requests" }).uncheck()
      await scrollToGamma(page)
      await expect(page.getByTestId("requests")).toHaveText("0:c")
      await centered(wheel(page), "Alpha")
      await expect(wheel(page).getByRole("option", { name: "Alpha", exact: true })).toHaveAttribute(
        "aria-selected",
        "true",
      )
      await page.waitForTimeout(500)
      await expect(page.getByTestId("requests")).toHaveText("0:c")
    })
  }
  test("immediate and delayed acceptance follow the parent value", async ({ page }) => {
    await page.goto(STORY)
    await scrollToGamma(page)
    await expect(page.getByTestId("accepted")).toHaveText("c")
    await centered(wheel(page), "Gamma")
    await page.goto(STORY)
    await page.getByRole("checkbox", { name: "Delay acceptance" }).check()
    await scrollToGamma(page)
    await expect(page.getByTestId("requests")).toHaveText("0:c")
    await centered(wheel(page), "Alpha")
    await expect(page.getByTestId("accepted")).toHaveText("c")
    await centered(wheel(page), "Gamma")
  })
  for (const action of [
    "Toggle availability",
    "Remove Gamma",
    "Disable Gamma",
    "Reorder choices",
    "Choose Beta externally",
  ]) {
    test(`pending scroll is cancelled by ${action}`, async ({ page }) => {
      await page.goto(STORY)
      // Start the real scroll and update the owner in the same task, before
      // the 120ms settle window. No synthetic selection/change event is used.
      await wheel(page).evaluate((el, label) => {
        const row = el.querySelectorAll<HTMLElement>('[role="option"]')[2]
        if (!row) throw new Error("Expected Gamma option")
        el.scrollTop +=
          row.getBoundingClientRect().top +
          row.clientHeight / 2 -
          (el.getBoundingClientRect().top + el.clientHeight / 2)
        el.dispatchEvent(new Event("scroll"))
        const action = [...document.querySelectorAll("button")].find((button) => button.textContent === label)
        if (!action) throw new Error(`Missing action: ${label}`)
        action.click()
      }, action)
      await page.waitForTimeout(600)
      await expect(page.getByTestId("requests")).toHaveText("none")
      if (action === "Toggle availability") {
        await centered(wheel(page), "Alpha")
        await page.getByRole("button", { name: action, exact: true }).click()
        await page.waitForTimeout(200)
        await expect(page.getByTestId("requests")).toHaveText("none")
      } else await centered(wheel(page), action === "Choose Beta externally" ? "Beta" : "Alpha")
    })
  }
  test("label-only updates keep the gesture and use the latest callback", async ({ page }) => {
    await page.goto(STORY)
    await wheel(page).evaluate((el) => {
      const row = el.querySelectorAll<HTMLElement>('[role="option"]')[2]
      if (!row) throw new Error("Expected Gamma option")
      el.scrollTop +=
        row.getBoundingClientRect().top + row.clientHeight / 2 - (el.getBoundingClientRect().top + el.clientHeight / 2)
      el.dispatchEvent(new Event("scroll"))
      const action0 = [...document.querySelectorAll("button")].find(
        (button) => button.textContent === "Replace callback",
      )
      if (!action0) throw new Error("Missing Replace callback action")
      action0.click()
      const action1 = [...document.querySelectorAll("button")].find(
        (button) => button.textContent === "Translate labels",
      )
      if (!action1) throw new Error("Missing Translate labels action")
      action1.click()
    })
    await expect(page.getByTestId("requests")).toHaveText("1:c")
    await centered(wheel(page), "Gamma")
  })
  test("DatePicker translations preserve both drums and month navigation does not commit a date", async ({ page }) => {
    await page.goto(STORY)
    await page.getByRole("button", { name: /September 2021/ }).click()
    const month = page.getByRole("listbox", { name: "Month", exact: true })
    const year = page.getByRole("listbox", { name: "Year", exact: true })
    const monthNode = await month.elementHandle()
    const yearNode = await year.elementHandle()
    if (!monthNode || !yearNode) throw new Error("Expected month and year drums")
    await month.focus()
    await page.keyboard.press("ArrowDown")
    await expect(page.getByTestId("requests")).toHaveText("none")
    await page
      .getByRole("button", { name: "Translate labels", exact: true })
      .evaluate((el) => (el as HTMLButtonElement).click())
    await expect(page.getByRole("listbox", { name: "Mois", exact: true })).toBeFocused()
    expect(
      await page
        .getByRole("listbox", { name: "Mois", exact: true })
        .evaluate((el, original) => el === original, monthNode),
    ).toBe(true)
    expect(
      await page
        .getByRole("listbox", { name: "Année", exact: true })
        .evaluate((el, original) => el === original, yearNode),
    ).toBe(true)
    await expect(page.getByTestId("requests")).toHaveText("none")
  })
  for (const theme of ["light", "dark"])
    for (const mode of ["normal", "os-increased", "app-increased", "forced-colors"]) {
      test(`translated name retains focused listbox (${theme}, ${mode})`, async ({ page }, testInfo) => {
        await page.emulateMedia({
          colorScheme: theme as "light" | "dark",
          contrast: mode === "os-increased" ? "more" : "no-preference",
          forcedColors: mode === "forced-colors" ? "active" : "none",
        })
        await page.goto(`${STORY}&globals=labTheme:${theme};labContrast:${mode === "app-increased" ? "on" : "auto"}`)
        await wheel(page).focus()
        const original = await wheel(page).elementHandle()
        if (!original) throw new Error("Expected wheel listbox")
        const before = await wheel(page).evaluate((el) => {
          const s = getComputedStyle(el)
          return {
            focused: el === document.activeElement,
            color: s.color,
            background: s.backgroundColor,
            border: s.borderColor,
            outline: s.outline,
            scrollTop: el.scrollTop,
            active: el.getAttribute("aria-activedescendant"),
          }
        })
        await page
          .getByRole("button", { name: "Translate labels", exact: true })
          .evaluate((el) => (el as HTMLButtonElement).click())
        await expect(wheel(page)).toBeFocused()
        const after = await wheel(page).evaluate((el, previous) => {
          const s = getComputedStyle(el)
          return {
            sameNode: el === previous,
            color: s.color,
            background: s.backgroundColor,
            border: s.borderColor,
            outline: s.outline,
            scrollTop: el.scrollTop,
            active: el.getAttribute("aria-activedescendant"),
            appActive: !!document.querySelector('[data-glass-contrast="on"]'),
            os: matchMedia("(prefers-contrast: more)").matches,
            forced: matchMedia("(forced-colors: active)").matches,
            ancestors: (() => {
              const rows = []
              for (let node = el.parentElement; node; node = node.parentElement)
                rows.push({ tag: node.tagName, background: getComputedStyle(node).backgroundColor })
              return rows
            })(),
          }
        }, original)
        expect(after.sameNode).toBe(true)
        expect(after.active).toBe(before.active)
        expect(after.scrollTop).toBe(before.scrollTop)
        if (mode === "app-increased") expect(after.appActive).toBe(true)
        if (mode === "os-increased") expect(after.os).toBe(true)
        if (mode === "forced-colors") expect(after.forced).toBe(true)
        await testInfo.attach("focus-and-colors", {
          body: JSON.stringify({ before, after }, null, 2),
          contentType: "application/json",
        })
      })
    }
  test("Picker in Dialog preserves draft and does not submit on selection", async ({ page }) => {
    await page.goto("/iframe.html?id=internal-picker-wheel-regressions--in-dialog&viewMode=story")
    await page.getByRole("button", { name: "Open choices", exact: true }).click()
    await page.getByRole("textbox", { name: "Draft", exact: true }).fill("kept draft")
    await page.getByRole("button", { name: "Delivery choice", exact: true }).click()
    await page.getByRole("option", { name: "Beta", exact: true }).click()
    await expect(page.getByRole("dialog")).toBeVisible()
    await expect(page.getByTestId("submits")).toHaveText("0")
    await expect(page.getByRole("button", { name: "Delivery choice", exact: true })).toBeFocused()
    await page.getByRole("button", { name: "Cancel", exact: true }).click()
    await page.getByRole("button", { name: "Open choices", exact: true }).click()
    await expect(page.getByRole("textbox", { name: "Draft", exact: true })).toHaveValue("kept draft")
  })
})
