import { expect, type Page, test } from "@playwright/test"

const story = (name = "interactions"): string => `/iframe.html?id=shared-p2-overlays--${name}&viewMode=story`
const tags = ["@browser-matrix"]
const openSheet = async (page: Page, name: string): Promise<void> => {
  await page.setViewportSize({ width: 768, height: 1000 })
  await page.emulateMedia({ reducedMotion: "no-preference" })
  await page.goto(story(name))
  await page.getByRole("button", { name: "Open controlled sheet" }).click()
  await expect(page.getByRole("dialog", { name: "Controlled details" })).toBeVisible()
  await page
    .locator(".lq-overlay-panel")
    .evaluate((el) =>
      Promise.all(el.getAnimations({ subtree: true }).map((animation) => animation.finished)).catch(() => {}),
    )
}
const dragSheet = async (page: Page): Promise<void> => {
  const handle = page.locator(".lq-sheet-handle")
  const rect = await handle.boundingBox()
  if (rect === null) throw new Error("Expected sheet handle")
  const x = rect.x + rect.width / 2,
    y = rect.y + rect.height / 2
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x, Math.min(990, y + 400), { steps: 8 })
  await page.mouse.up()
}

test.describe("P2 overlays", () => {
  test("Menu ReactNode names and removed submenu focus remain correct", { tag: tags }, async ({ page }) => {
    await page.goto(story())
    await page.getByRole("button", { name: "Nested commands" }).click()
    await expect(page.getByRole("menu", { name: "Nested commands", exact: true })).toBeVisible()
    await page.getByRole("menuitem", { name: "More" }).focus()
    await page.keyboard.press("Space")
    await expect(page.getByRole("menuitem", { name: "Child A" })).toBeFocused()
    await page.getByRole("button", { name: "Remove active child" }).evaluate((el) => (el as HTMLElement).click())
    await expect(page.getByRole("menuitem", { name: "Child B" })).toBeFocused()
    await page.keyboard.press("Home")
    await expect(page.getByRole("menuitem", { name: "Child B" })).toBeFocused()
    await page.keyboard.press("ArrowLeft")
    await expect(page.getByRole("menuitem", { name: "More" })).toBeFocused()
    await page.keyboard.press("Enter")
    await expect(page.getByRole("menuitem", { name: "Child B" })).toBeFocused()
  })
  test("Tooltip combines focus/hover and preserves changing help descriptions", { tag: tags }, async ({ page }) => {
    await page.goto(story())
    const trigger = page.getByRole("button", { name: "Tooltip trigger" })
    await expect(trigger).toHaveAttribute("aria-describedby", "p2-persistent-help")
    await trigger.focus()
    const panel = page.getByRole("tooltip")
    await expect(panel).toBeVisible()
    await expect(trigger).toHaveAccessibleDescription("Persistent help Additional help")
    await trigger.hover()
    await page.getByRole("button", { name: "Other focus target" }).hover()
    // Wait beyond the actual grace via the browser clock while retaining focus.
    await page.clock.install()
    await page.clock.runFor(200)
    await expect(panel).toBeVisible()
    await expect(trigger).toBeFocused()
    await trigger.evaluate((el) => el.setAttribute("aria-describedby", "p2-persistent-error"))
    await expect(trigger).toHaveAccessibleDescription("Persistent error Additional help")
    await page.keyboard.press("Escape")
    await expect(panel).toHaveCount(0)
    await expect(trigger).toHaveAttribute("aria-describedby", "p2-persistent-error")
    await trigger.hover()
    await page.clock.runFor(100)
    await expect(panel).toHaveCount(0)
    await page.getByRole("button", { name: "Other focus target" }).hover()
    await page.getByRole("button", { name: "Other focus target" }).focus()
    await trigger.focus()
    await expect(page.getByRole("tooltip")).toBeVisible()
  })
  test("PageControl ignores an outside drag but keeps local primary scrubbing", { tag: tags }, async ({ page }) => {
    await page.goto(story())
    const origin = page.getByRole("button", { name: "Outside drag origin" })
    const last = page.getByRole("tab", { name: "Page 4 of 4" })
    const box = await last.boundingBox()
    if (box === null) throw new Error("Expected page dot")
    await origin.hover()
    await page.mouse.down()
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 8 })
    await page.mouse.up()
    await expect(page.getByTestId("p2-page-value")).toHaveText("0")
    await page.getByRole("tab", { name: "Page 1 of 4" }).hover()
    await page.mouse.down()
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 8 })
    await expect(page.getByRole("tablist", { name: "Scrub pages" })).toHaveAttribute("data-interacting", "true")
    await page.mouse.up()
    await expect(page.getByTestId("p2-page-value")).toHaveText("3")
    await expect(page.getByRole("tablist", { name: "Scrub pages" })).not.toHaveAttribute("data-interacting")
  })
  test("late background nodes are inert while newly opened owned portals remain interactive", { tag: tags }, async ({
    page,
  }) => {
    await page.goto(story())
    await page.getByRole("button", { name: "Open isolation modal" }).click()
    await page.getByRole("button", { name: "Mount background content" }).click()
    const late = page.getByTestId("p2-background").locator("button")
    await expect(late).toHaveAttribute("inert")
    await expect(late).toHaveAttribute("aria-hidden", "true")
    await page.evaluate(() => {
      const button = document.createElement("button")
      button.id = "p2-body-late"
      button.textContent = "Late body button"
      button.setAttribute("aria-hidden", "false")
      document.body.appendChild(button)
    })
    const bodyLate = page.locator("#p2-body-late")
    await expect(bodyLate).toHaveAttribute("inert")
    await bodyLate.evaluate((el) => el.focus())
    await expect(bodyLate).not.toBeFocused()
    await page.getByRole("button", { name: "Open owned popup" }).click()
    await expect(page.getByRole("dialog", { name: "Owned portal" })).not.toHaveAttribute("inert")
    await page.getByRole("button", { name: "Owned popup action" }).click()
    await page.keyboard.press("Escape")
    await page.keyboard.press("Escape")
    await expect(page.getByRole("dialog")).toHaveCount(0)
    await expect(late).not.toHaveAttribute("inert")
    await expect(late).toHaveAttribute("aria-hidden", "false")
    await expect(bodyLate).not.toHaveAttribute("inert")
    await expect(bodyLate).toHaveAttribute("aria-hidden", "false")
  })
  for (const name of ["sheet-reject", "sheet-fractional-reject", "sheet-content-reject"]) {
    test(`${name} settles a refused dismissal at its allowed height`, { tag: tags }, async ({ page }) => {
      await openSheet(page, name)
      const content = name === "sheet-content-reject"
      await dragSheet(page)
      await expect(page.getByTestId("p2-sheet-requests")).toHaveText("1")
      await expect(page.getByRole("dialog", { name: "Controlled details" })).toBeVisible()
      await expect
        .poll(() =>
          page.locator(".lq-sheet").evaluate((el) => (el as HTMLElement).style.getPropertyValue("--lq-sheet-height")),
        )
        .toBe(content ? "auto" : "50dvh")
    })
  }
  test("accepted drag dismissal exits at the actual released height", { tag: tags }, async ({ page }) => {
    await openSheet(page, "sheet-accept")
    const handle = page.locator(".lq-sheet-handle")
    const box = await handle.boundingBox()
    if (box === null) throw new Error("Expected handle")
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
    await page.mouse.down()
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2 + 400, { steps: 8 })
    await page.locator(".lq-sheet").evaluate((card) => {
      const capture = {
        releaseHeight: (card as HTMLElement).style.getPropertyValue("--lq-sheet-height"),
        exitHeight: "",
        closed: null as string | null,
        ready: false,
      }
      ;(window as unknown as { p2SheetCapture: typeof capture }).p2SheetCapture = capture
      window.addEventListener(
        "pointerup",
        () =>
          requestAnimationFrame(() => {
            capture.exitHeight = (card as HTMLElement).style.getPropertyValue("--lq-sheet-height")
            capture.closed = card.closest(".lq-overlay")?.getAttribute("data-state") ?? null
            capture.ready = true
          }),
        { once: true },
      )
    })
    await page.mouse.up()
    await expect
      .poll(() =>
        page.evaluate(() => (window as unknown as { p2SheetCapture: { ready: boolean } }).p2SheetCapture.ready),
      )
      .toBe(true)
    const result = await page.evaluate(
      () =>
        (window as unknown as { p2SheetCapture: { releaseHeight: string; exitHeight: string; closed: string | null } })
          .p2SheetCapture,
    )
    expect(result.closed).toBe("closed")
    expect(result.exitHeight).toBe(result.releaseHeight)
    expect(Number.parseFloat(result.exitHeight)).toBeLessThan(25)
    await expect(page.locator(".lq-sheet")).toHaveCount(0)
  })
  test("a controlled parent can reject once then accept a later drag", { tag: tags }, async ({ page }) => {
    await openSheet(page, "sheet-reject-once")
    await dragSheet(page)
    await expect(page.getByTestId("p2-sheet-requests")).toHaveText("1")
    await expect
      .poll(() =>
        page.locator(".lq-sheet").evaluate((el) => (el as HTMLElement).style.getPropertyValue("--lq-sheet-height")),
      )
      .toBe("50dvh")
    await page
      .locator(".lq-sheet")
      .evaluate((el) => Promise.all(el.getAnimations().map((animation) => animation.finished)).catch(() => {}))
    await dragSheet(page)
    await expect(page.getByTestId("p2-sheet-requests")).toHaveText("2")
    await expect(page.locator(".lq-sheet")).toHaveCount(0)
  })
  test("a delayed accepted close first settles and then closes without a height reset", { tag: tags }, async ({
    page,
  }) => {
    await openSheet(page, "sheet-delayed")
    await dragSheet(page)
    await expect(page.getByTestId("p2-sheet-requests")).toHaveText("1")
    await expect
      .poll(() =>
        page.locator(".lq-sheet").evaluate((el) => (el as HTMLElement).style.getPropertyValue("--lq-sheet-height")),
      )
      .toBe("50dvh")
    await expect(page.locator(".lq-sheet")).toHaveCount(0)
  })
})
