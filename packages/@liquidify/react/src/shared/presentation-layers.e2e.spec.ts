import { expect, test } from "@playwright/test"

const story = (name = "dialog-owned"): string => `/iframe.html?id=shared-presentation-layers--${name}&viewMode=story`
const engines = ["@safari"]

test.describe("Presentation layer composition", () => {
  for (const host of ["dialog", "alert", "sheet"]) {
    for (const initiallyOpen of [false, true]) {
      test(`${host}: ${initiallyOpen ? "initially open" : "later opened"} popup keeps pointer and focus ownership and one Escape per layer`, {
        tag: engines,
      }, async ({ page }) => {
        await page.goto(story(`${host}-${initiallyOpen ? "initially-open" : "owned"}`))
        await page.getByRole("button", { name: "Launch host" }).focus()
        await page.keyboard.press("Enter")
        if (!initiallyOpen) await page.getByRole("button", { name: "Choose option" }).click()
        const popup = page.getByRole("dialog", { name: "Owned popup" })
        const ownedAction = page.getByRole("button", { name: "Owned action", exact: true })
        await expect(popup).toBeVisible()
        await expect(popup).not.toHaveAttribute("inert")
        await ownedAction.click()
        await expect(page.getByRole("dialog", { name: "Host modal" })).toBeVisible()
        await expect(page.getByText("Action executions: 1", { exact: true })).toBeVisible()
        await ownedAction.focus()
        await page.keyboard.press("Tab")
        await expect(page.getByRole("button", { name: "Open nested modal" })).toBeFocused()
        await page.keyboard.press("Escape")
        await expect(popup).toHaveCount(0)
        await expect(page.getByRole("dialog", { name: "Host modal" })).toBeVisible()
        await expect(page.getByRole("button", { name: "Choose option" })).toBeFocused()
        await page.keyboard.press("Escape")
        await expect(page.locator(".lq-overlay")).toHaveCount(0)
        await expect(page.getByRole("button", { name: "Launch host" })).toBeFocused()
      })
    }
  }

  test("an initially open Menu with delayed content registers above its owning modal", { tag: engines }, async ({
    page,
  }) => {
    await page.goto(story("dialog-initially-open-menu"))
    await page.getByRole("button", { name: "Launch host" }).focus()
    await page.keyboard.press("Enter")
    const menu = page.getByRole("menu", { name: "Menu commands" })
    await expect(menu).toBeVisible()
    await expect(menu).not.toHaveAttribute("inert")
    expect(
      await menu.evaluate(
        (panel) =>
          Number.parseFloat(getComputedStyle(panel).zIndex) >
          Number.parseFloat(getComputedStyle(document.querySelector(".lq-overlay") as Element).zIndex),
      ),
    ).toBe(true)
    await page.getByRole("menuitem", { name: "Menu action" }).focus()
    await page.keyboard.press("Escape")
    await expect(menu).toHaveCount(0)
    await expect(page.getByRole("dialog", { name: "Host modal" })).toBeVisible()
    await page.getByRole("button", { name: "Menu commands" }).click()
    await page.getByRole("menuitem", { name: "Menu action" }).click()
    await expect(page.getByText("Action executions: 1", { exact: true })).toBeVisible()
    await expect(page.getByRole("dialog", { name: "Host modal" })).toBeVisible()
  })

  test("a modal opened from an owned popup takes focus and dismisses before its owners", { tag: engines }, async ({
    page,
  }) => {
    await page.goto(story())
    await page.getByRole("button", { name: "Launch host" }).focus()
    await page.keyboard.press("Enter")
    await page.getByRole("button", { name: "Choose option" }).click()
    await page.getByRole("button", { name: "Open nested modal" }).click()
    const nested = page.getByRole("dialog", { name: "Nested modal", exact: true })
    await expect(nested).toBeVisible()
    await expect(page.getByRole("button", { name: "Nested action" })).toBeFocused()
    await page.keyboard.press("Escape")
    await expect(nested).toHaveCount(0)
    await expect(page.getByRole("dialog", { name: "Owned popup" })).toBeVisible()
    await page.keyboard.press("Escape")
    await expect(page.getByRole("dialog", { name: "Owned popup" })).toHaveCount(0)
    await expect(page.getByRole("dialog", { name: "Host modal" })).toBeVisible()
  })

  test("a retained ActionSheet exit is inert and cannot execute a command twice", { tag: engines }, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" })
    await page.goto(story())
    await page.getByRole("button", { name: "Launch host" }).focus()
    await page.keyboard.press("Enter")
    await page.getByRole("button", { name: "Commands", exact: true }).click()
    const result = await page.getByRole("menuitem", { name: "Perform command" }).evaluate((row) => {
      const panel = row.closest<HTMLElement>(".lq-popup-content")
      if (panel === null) throw new Error("Expected mounted popup panel")
      const sameNode = panel
      ;(row as HTMLElement).click()
      return new Promise<{ inert: boolean; hidden: string | null; retained: boolean; unchanged: boolean }>(
        (resolve) => {
          requestAnimationFrame(() => {
            ;(row as HTMLElement).click()
            resolve({
              inert: panel.inert,
              hidden: panel.getAttribute("aria-hidden"),
              retained: panel.isConnected,
              unchanged: panel === sameNode,
            })
          })
        },
      )
    })
    expect(result).toEqual({ inert: true, hidden: "true", retained: true, unchanged: true })
    await expect(page.getByText("Action executions: 1", { exact: true })).toBeVisible()
    await expect(page.locator(".lq-action-sheet")).toHaveCount(0)
  })

  test("disclosure collapse deactivates its body portal and interrupted reopen retains it", { tag: engines }, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" })
    await page.goto(story())
    await page.getByRole("button", { name: "Launch host" }).focus()
    await page.keyboard.press("Enter")
    await page.getByRole("button", { name: "Disclosure popup", exact: true }).click()
    const action = page.getByRole("button", { name: "Disclosure popup action", exact: true })
    await action.focus()
    const result = await action.evaluate((child) => {
      const panel = child.closest<HTMLElement>(".lq-popup-content")
      const header = document.querySelector<HTMLButtonElement>(".lq-disclosure-group-header")
      if (panel === null || header === null) throw new Error("Expected disclosure popup and header")
      header.click()
      return new Promise<{
        closedInert: boolean
        closedHidden: string | null
        reopenedSameNode: boolean
        reopenedActive: boolean
      }>((resolve) => {
        requestAnimationFrame(() => {
          const closedInert = panel.inert,
            closedHidden = panel.getAttribute("aria-hidden")
          ;(child as HTMLElement).click()
          header.click()
          requestAnimationFrame(() => {
            resolve({
              closedInert,
              closedHidden,
              reopenedSameNode: panel.isConnected && panel.contains(child),
              reopenedActive: !panel.inert && panel.getAttribute("aria-hidden") !== "true",
            })
          })
        })
      })
    })
    expect(result).toEqual({ closedInert: true, closedHidden: "true", reopenedSameNode: true, reopenedActive: true })
    await expect(page.getByText("Disclosure executions: 0", { exact: true })).toBeVisible()
    await action.click()
    await expect(page.getByText("Disclosure executions: 1", { exact: true })).toBeVisible()
  })

  test("programmatic collapse returns disclosure focus and hides retained child interaction", {
    tag: engines,
  }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" })
    await page.goto(story())
    await page.getByRole("button", { name: "Launch host" }).focus()
    await page.keyboard.press("Enter")
    await page.getByRole("button", { name: "Disclosure action" }).focus()
    const result = await page.getByRole("button", { name: "Advanced", exact: true }).evaluate((header) => {
      const child = document.querySelector<HTMLElement>(".lq-disclosure-group-content button")
      if (child === null) throw new Error("Expected mounted disclosure child")
      const region = child.closest<HTMLElement>(".lq-disclosure-group-content")
      if (region === null) throw new Error("Expected mounted disclosure region")
      ;(header as HTMLElement).click()
      return new Promise<{ inert: boolean; hidden: string | null; retained: boolean; focused: boolean }>((resolve) => {
        requestAnimationFrame(() => {
          child.click()
          resolve({
            inert: region.inert,
            hidden: region.getAttribute("aria-hidden"),
            retained: region.isConnected,
            focused: document.activeElement === header,
          })
        })
      })
    })
    expect(result).toEqual({ inert: true, hidden: "true", retained: true, focused: true })
    await expect(page.getByText("Disclosure executions: 0", { exact: true })).toBeVisible()
    await expect(page.locator(".lq-disclosure-group-content")).toHaveCount(0)
  })
})
