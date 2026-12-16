import { expect, type Locator, type Page, test } from "@playwright/test"

const STORY = "/iframe.html?id=controls-slider--p-3-controls-contract&viewMode=story"
const SEGMENTS = ["P3 Picker segments", "P3 Segments"] as const

async function parentClick(page: Page, name: string) {
  // Updating a parent while the native mouse remains held must not release it.
  await page.getByRole("button", { name, exact: true }).evaluate((element: HTMLButtonElement) => element.click())
}

async function center(locator: Locator) {
  await locator.scrollIntoViewIfNeeded()
  const rect = await locator.boundingBox()
  if (rect === null) throw new Error("Control has no rendered bounds")
  return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 }
}

async function expectAligned(root: Locator) {
  await expect
    .poll(() =>
      root.evaluate((element) => {
        const selected = element.querySelector('label[data-selected="true"]')
        const indicator = element.querySelector(".lq-segmented-control-indicator")
        if (selected === null || indicator === null) throw new Error("Selected indicator is missing")
        const label = selected.getBoundingClientRect()
        const pill = indicator.getBoundingClientRect()
        return Math.abs(label.x + label.width / 2 - pill.x - pill.width / 2)
      }),
    )
    .toBeLessThan(1.5)
}

test.describe("Approved P3 controls browser contracts", { tag: "@browser-matrix" }, () => {
  let pageErrors: string[] = []

  test.beforeEach(async ({ page }) => {
    pageErrors = []
    page.on("pageerror", (error) => pageErrors.push(error.message))
    await page.setViewportSize({ width: 720, height: 1000 })
    await page.goto(STORY)
    await expect(page.getByRole("radiogroup", { name: "P3 Segments", exact: true })).toBeVisible()
    await page.evaluate(() => document.fonts.ready)
  })

  test.afterEach(() => {
    expect(pageErrors).toEqual([])
  })

  for (const name of SEGMENTS) {
    test(`${name} keeps the selected indicator aligned across direction, distribution, and resize`, async ({
      page,
    }) => {
      const root = page.getByRole("radiogroup", { name, exact: true })
      await expectAligned(root)
      await parentClick(page, "Select last option")
      for (const rtl of [false, true]) {
        if (rtl) await parentClick(page, "Toggle direction")
        for (const fit of [false, true]) {
          if (fit) await parentClick(page, "Toggle fit distribution")
          for (const width of [720, 390]) {
            await page.setViewportSize({ width, height: 1000 })
            await expectAligned(root)
          }
          if (fit) await parentClick(page, "Toggle fit distribution")
        }
      }
      await expect(page.getByTestId("p3-requests")).toHaveText("[]")
    })

    test(`${name} maps RTL physical pointer and horizontal keys while retaining vertical order`, async ({ page }) => {
      const root = page.getByRole("radiogroup", { name, exact: true })
      await parentClick(page, "Toggle direction")
      await parentClick(page, "Toggle parent acceptance")
      await root.locator("label").nth(2).click()
      await expect(root.locator("input:checked")).toHaveValue("c")
      await root.locator("input:checked").focus()
      for (const [key, value] of [
        ["ArrowRight", "b"],
        ["ArrowLeft", "c"],
        ["Home", "a"],
        ["ArrowLeft", "b"],
        ["ArrowUp", "a"],
        ["ArrowDown", "b"],
        ["End", "c"],
        ["Home", "a"],
      ] as const) {
        await page.keyboard.press(key)
        await expect(root.locator("input:checked")).toHaveValue(value)
      }
      const start = await center(root.locator("label").nth(0))
      const end = await center(root.locator("label").nth(2))
      await page.mouse.move(start.x, start.y)
      await page.mouse.down()
      await page.mouse.move(end.x, end.y, { steps: 4 })
      await page.mouse.up()
      await expect(root.locator("input:checked")).toHaveValue("c")
      await expectAligned(root)
    })

    for (const interruption of ["disable-reenable-held", "lost-capture"] as const) {
      test(`${name} cancels ${interruption} and preserves keyboard plus the next pointer`, async ({ page }) => {
        const root = page.getByRole("radiogroup", { name, exact: true })
        const start = await center(root.locator("label").nth(0))
        const end = await center(root.locator("label").nth(2))
        await page.mouse.move(start.x, start.y)
        await page.mouse.down()
        if (interruption === "disable-reenable-held") {
          await parentClick(page, "Toggle controls disabled")
          await expect(root).toHaveAttribute("aria-disabled", "true")
          await parentClick(page, "Toggle controls disabled")
          await expect(root).not.toHaveAttribute("aria-disabled", "true")
        } else {
          await root.evaluate((element: HTMLDivElement) => {
            element.addEventListener(
              "gotpointercapture",
              (event) => element.setAttribute("data-probe-pointer-id", String(event.pointerId)),
              { once: true },
            )
            element.addEventListener(
              "lostpointercapture",
              () => element.setAttribute("data-probe-capture-lost", "true"),
              { once: true },
            )
          })
          // Native capture overrides are processed by the next pointer event.
          await page.mouse.move(start.x + 12, start.y)
          await root.evaluate((element) => {
            const id = element.getAttribute("data-probe-pointer-id")
            if (id === null || !element.hasPointerCapture(Number(id)))
              throw new Error("Control did not capture the mouse")
            element.releasePointerCapture(Number(id))
          })
          await page.mouse.move(start.x + 13, start.y)
          await expect(root).toHaveAttribute("data-probe-capture-lost", "true")
        }
        await page.mouse.move(end.x, end.y, { steps: 3 })
        await page.mouse.up()
        await expect(page.getByTestId("p3-requests")).toHaveText("[]")
        await root.locator("input").nth(2).focus()
        await page.keyboard.press("Space")
        await expect(page.getByTestId("p3-requests")).toHaveText('["c"]')
        await root.locator("label").nth(2).click()
        await expect(page.getByTestId("p3-requests")).toHaveText('["c","c"]')
        await expect(root.locator("input:checked")).toHaveValue("a")
        await expectAligned(root)
      })
    }

    test(`${name} ignores a secondary label press including its native forwarded click`, async ({ page }) => {
      const root = page.getByRole("radiogroup", { name, exact: true })
      await root.locator("label").nth(2).click({ button: "right" })
      await expect(page.getByTestId("p3-requests")).toHaveText("[]")
      await expect(root.locator("input:checked")).toHaveValue("a")
      await expectAligned(root)
    })

    test(`${name} requests a rejected tap once and settles on the authoritative selection`, async ({ page }) => {
      const root = page.getByRole("radiogroup", { name, exact: true })
      await root.locator("label").nth(2).click()
      await expect(page.getByTestId("p3-requests")).toHaveText('["c"]')
      await expect(root.locator("input:checked")).toHaveValue("a")
      await expectAligned(root)
    })

    test(`${name} keeps one enabled Tab entry after removal without inventing a selection`, async ({ page }) => {
      const root = page.getByRole("radiogroup", { name, exact: true })
      await parentClick(page, "Toggle selected removal")
      await expect(root.locator("input:checked")).toHaveCount(0)
      await expect(root.locator('input[tabindex="0"]:enabled')).toHaveCount(1)
      await expect(page.getByTestId("p3-requests")).toHaveText("[]")
    })
  }

  test("Slider ignores secondary pointer activation and retains its controlled value", async ({ page }) => {
    const slider = page.getByRole("slider", { name: "P3 RTL Slider", exact: true })
    const point = await center(slider)
    await page.mouse.click(point.x, point.y, { button: "right" })
    await expect(page.getByTestId("p3-requests")).toHaveText("[]")
    await expect(slider).toHaveAttribute("aria-valuenow", "0.25")
  })
})
