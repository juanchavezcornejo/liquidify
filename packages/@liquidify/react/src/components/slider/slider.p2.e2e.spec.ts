import { expect, type Locator, type Page, test } from "@playwright/test"

let pageErrors: string[] = []

const STORY = "/iframe.html?id=controls-slider--p-2-controls-contract&viewMode=story"

async function center(locator: Locator) {
  await locator.scrollIntoViewIfNeeded()
  const box = await locator.boundingBox()
  if (box === null) throw new Error("Control has no rendered box")
  return { x: box.x + box.width / 2, y: box.y + box.height / 2, box }
}

async function parentClick(page: Page, name: string) {
  // A parent update while a real pointer remains held. DOM click avoids
  // releasing that pointer on the fixture's external state-change control.
  await page.getByRole("button", { name, exact: true }).evaluate((element: HTMLButtonElement) => element.click())
}

async function nativeColor(input: Locator, color: string) {
  await input.evaluate((element: HTMLInputElement, next) => {
    const descriptor = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")
    if (descriptor?.set === undefined) throw new Error("Native value setter unavailable")
    descriptor.set.call(element, next)
    element.dispatchEvent(new Event("input", { bubbles: true }))
  }, color)
}

test.describe("P2 controls interaction contracts", { tag: "@browser-matrix" }, () => {
  test.beforeEach(async ({ page }) => {
    pageErrors = []
    page.on("pageerror", (error) => pageErrors.push(error.message))
    await page.goto(STORY)
    await expect(page.getByRole("slider", { name: "P2 volume" })).toBeVisible()
  })

  test.afterEach(() => {
    expect(pageErrors).toEqual([])
  })

  test("ColorPicker restores rejected/transformed requests and never writes accepted live input steps", async ({
    page,
  }) => {
    const input = page.getByLabel("Explicit stroke", { exact: true })
    await expect(input).toHaveAttribute("type", "color")
    await nativeColor(input, "#0000ff")
    await expect(page.getByTestId("color-request")).toHaveText("#0000ff")
    await expect(input).toHaveValue("#ff0000")
    await page.getByLabel("Color policy").selectOption("transform")
    await nativeColor(input, "#0000ff")
    await expect(input).toHaveValue("#00ff00")
    await page.getByLabel("Color policy").selectOption("delay")
    await nativeColor(input, "#ff00ff")
    await expect(input).toHaveValue("#00ff00")
    await page.getByRole("button", { name: "Accept pending color" }).click()
    await expect(input).toHaveValue("#ff00ff")
    await page.getByLabel("Color policy").selectOption("accept")
    await input.evaluate((element: HTMLInputElement) => {
      const own = Object.getOwnPropertyDescriptor(element, "value")
      const native = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")
      const descriptor = own ?? native
      if (descriptor?.get === undefined || descriptor.set === undefined) throw new Error("Value access unavailable")
      const probe = element as HTMLInputElement & { reconciliationWrites: number }
      probe.reconciliationWrites = 0
      Object.defineProperty(element, "value", {
        configurable: true,
        get: () => descriptor.get?.call(element),
        set: (next: string) => {
          probe.reconciliationWrites++
          descriptor.set?.call(element, next)
        },
      })
    })
    await nativeColor(input, "#0000ff")
    await expect(page.getByTestId("color-committed")).toHaveText("#0000ff")
    await nativeColor(input, "#00ffff")
    await expect(page.getByTestId("color-committed")).toHaveText("#00ffff")
    expect(
      await input.evaluate(
        (element) => (element as HTMLInputElement & { reconciliationWrites: number }).reconciliationWrites,
      ),
    ).toBe(0)
  })

  test("DatePicker bounds retain an enabled Tab target without requesting selection", async ({ page }) => {
    const calendar = page.getByRole("group", { name: "Bounded date" })
    await calendar.locator('[data-date="2021-09-15"]').focus()
    await parentClick(page, "Limit September days")
    const target = calendar.locator('[role="gridcell"][tabindex="0"]')
    await expect(target).toHaveCount(1)
    await expect(target).toHaveAttribute("data-date", "2021-09-20")
    await expect(target).toBeFocused()
    await expect(calendar.locator('[data-date="2021-09-15"]')).toHaveAttribute("aria-selected", "true")
    await expect(page.getByTestId("date-requests")).toHaveText("0")
    await page.getByRole("button", { name: "Block September" }).click()
    await expect(target).toHaveCount(0)
    await calendar.getByRole("button", { name: "Next month" }).click()
    await expect(target).toHaveAttribute("data-date", "2021-10-01")
    await target.focus()
    await expect(target).toBeFocused()
    await expect(page.getByTestId("date-requests")).toHaveText("0")
  })

  test("Slider balances real outside release and disabling while captured", async ({ page }) => {
    const slider = page.getByRole("slider", { name: "P2 volume" })
    let point = await center(slider)
    await page.mouse.move(point.x, point.y)
    await page.mouse.down()
    await expect(page.getByTestId("slider-edits")).toHaveText("[true]")
    await page.mouse.move(1, 1)
    await page.mouse.up()
    await expect(page.getByTestId("slider-edits")).toHaveText("[true,false]")
    point = await center(slider)
    await page.mouse.move(point.x, point.y)
    await page.mouse.down()
    await parentClick(page, "Toggle Slider disabled")
    await expect(page.getByTestId("slider-edits")).toHaveText("[true,false,true,false]")
    const value = await slider.getAttribute("aria-valuenow")
    await page.mouse.move(point.box.x + point.box.width, point.y)
    await page.mouse.up()
    await expect(slider).toHaveAttribute("aria-valuenow", value ?? "")
    await expect(page.getByTestId("slider-edits")).toHaveText("[true,false,true,false]")
  })

  test("Stepper balances outside release, disable, and unmount without turning an outside release into a click", async ({
    page,
  }) => {
    const increment = page.getByRole("button", { name: "P2 quantity, Increment" })
    let point = await center(increment)
    await page.mouse.move(point.x, point.y)
    await page.mouse.down()
    await page.mouse.move(1, 1)
    await page.mouse.up()
    await expect(page.getByTestId("stepper-edits")).toHaveText("[true,false]")
    await expect(page.getByTestId("stepper-changes")).toHaveText("0")
    point = await center(increment)
    await page.mouse.move(point.x, point.y)
    await page.mouse.down()
    await parentClick(page, "Toggle Stepper disabled")
    await page.mouse.up()
    await expect(page.getByTestId("stepper-edits")).toHaveText("[true,false,true,false]")
    await page.getByRole("button", { name: "Toggle Stepper disabled", exact: true }).click()
    point = await center(increment)
    await page.mouse.move(point.x, point.y)
    await page.mouse.down()
    await parentClick(page, "Toggle Stepper mounted")
    await page.mouse.up()
    await expect(page.getByTestId("stepper-edits")).toHaveText("[true,false,true,false,true,false]")
    await expect(page.getByTestId("stepper-changes")).toHaveText("0")
  })

  for (const callback of [false, true]) {
    test(`Approved Stepper interrupted press cancellation preserves native keyboard/fresh/outside behavior (callback=${callback})`, async ({
      page,
    }) => {
      const label = callback ? "P2 custom quantity" : "P2 quantity"
      const increment = page.getByRole("button", { name: `${label}, Increment`, exact: true })
      const button = callback ? "Toggle callback Stepper disabled" : "Toggle Stepper disabled"
      const changes = page.getByTestId(callback ? "callback-stepper-changes" : "stepper-changes")
      const edits = page.getByTestId(callback ? "callback-stepper-edits" : "stepper-edits")
      let point = await center(increment)
      await page.mouse.move(point.x, point.y)
      await page.mouse.down()
      await expect(edits).toHaveText("[true]")
      await parentClick(page, button)
      await expect(increment).toBeDisabled()
      await parentClick(page, button)
      await expect(increment).toBeEnabled()
      point = await center(increment)
      await page.mouse.move(point.x, point.y)
      await page.mouse.up()
      await expect(changes).toHaveText("0")
      await expect(edits).toHaveText("[true,false]")
      await increment.focus()
      await page.keyboard.press("Enter")
      await expect(changes).toHaveText("1")
      // Editing-log text can reflow this fixture on down. Follow the actual
      // segment before up so this is a fresh activation, not outside-release.
      point = await center(increment)
      await page.mouse.move(point.x, point.y)
      await page.mouse.down()
      point = await center(increment)
      await page.mouse.move(point.x, point.y)
      await page.mouse.up()
      await expect(changes).toHaveText("2")
      point = await center(increment)
      await page.mouse.move(point.x, point.y)
      await page.mouse.down()
      await page.mouse.move(1, 1)
      await page.mouse.up()
      await expect(changes).toHaveText("2")
    })
  }

  test("Toggle cancels a real captured drag when disabled, then starts a fresh gesture", async ({ page }) => {
    const toggle = page.getByRole("switch", { name: "P2 power" })
    const point = await center(toggle)
    await toggle.evaluate((element) =>
      element.addEventListener("pointerdown", (event) => {
        ;(element as HTMLButtonElement & { lastPointer: number }).lastPointer = (event as PointerEvent).pointerId
      }),
    )
    await page.mouse.move(point.box.x + 2, point.y)
    await page.mouse.down()
    await page.mouse.move(point.box.x + point.box.width - 2, point.y)
    expect(
      await toggle.evaluate((element) =>
        element.hasPointerCapture((element as HTMLButtonElement & { lastPointer: number }).lastPointer),
      ),
    ).toBe(true)
    await parentClick(page, "Toggle switch disabled")
    await expect(toggle).toBeDisabled()
    expect(
      await toggle.evaluate((element) =>
        element.hasPointerCapture((element as HTMLButtonElement & { lastPointer: number }).lastPointer),
      ),
    ).toBe(false)
    await page.mouse.up()
    await expect(page.getByTestId("toggle-changes")).toHaveText("0")
    await expect(toggle).toHaveAttribute("aria-checked", "false")
    await page.getByRole("button", { name: "Toggle switch disabled", exact: true }).click()
    await toggle.click()
    await expect(page.getByTestId("toggle-changes")).toHaveText("1")
    await expect(toggle).toHaveAttribute("aria-checked", "true")
  })

  test("Toggle disable and re-enable while the same pointer is held suppresses its stale click and preserves the next gesture", async ({
    page,
  }) => {
    const toggle = page.getByRole("switch", { name: "P2 power" })
    const point = await center(toggle)
    await page.mouse.move(point.box.x + 2, point.y)
    await page.mouse.down()
    await page.mouse.move(point.box.x + point.box.width - 2, point.y)
    await parentClick(page, "Toggle switch disabled")
    await expect(toggle).toBeDisabled()
    await parentClick(page, "Toggle switch disabled")
    await expect(toggle).toBeEnabled()
    await page.mouse.up()
    await expect(page.getByTestId("toggle-changes")).toHaveText("0")
    await expect(toggle).toHaveAttribute("aria-checked", "false")
    await toggle.click()
    await expect(page.getByTestId("toggle-changes")).toHaveText("1")
    await expect(toggle).toHaveAttribute("aria-checked", "true")
  })

  for (const key of ["Enter", "Space"]) {
    test(`Toggle ${key} remains usable while a disabled/re-enabled pointer is still held`, async ({ page }) => {
      const toggle = page.getByRole("switch", { name: "P2 power" })
      const point = await center(toggle)
      await page.mouse.move(point.box.x + 2, point.y)
      await page.mouse.down()
      await parentClick(page, "Toggle switch disabled")
      await expect(toggle).toBeDisabled()
      await parentClick(page, "Toggle switch disabled")
      await expect(toggle).toBeEnabled()
      await toggle.focus()
      await page.keyboard.press(key)
      await expect(page.getByTestId("toggle-changes")).toHaveText("1")
      await page.mouse.up()
      await expect(page.getByTestId("toggle-changes")).toHaveText("1")
      await expect(toggle).toHaveAttribute("aria-checked", "true")
      await toggle.click()
      await expect(page.getByTestId("toggle-changes")).toHaveText("2")
      await expect(toggle).toHaveAttribute("aria-checked", "false")
    })
  }

  for (const key of ["Enter", "Space"]) {
    test(`Mixed Toggle backing true notifies once through ${key}`, async ({ page }) => {
      const checkbox = page.getByRole("checkbox", { name: "Mixed permissions" })
      await expect(checkbox).toHaveAttribute("aria-checked", "mixed")
      await checkbox.focus()
      await page.keyboard.press(key)
      await expect(page.getByTestId("mixed-requests")).toHaveText("1")
      await expect(checkbox).toHaveAttribute("aria-checked", "true")
    })
  }
})
