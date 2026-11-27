import { expect, type Locator, test } from "@playwright/test"

const STORY = "/iframe.html?id=presentational-dialog--directionality&viewMode=story"

/** Measure painted text against the slot's content box, independent of its CSS spelling. */
const textPosition = async (slot: Locator) =>
  slot.evaluate((element) => {
    const text = element.querySelector(".lq-text")
    if (!text) throw new Error("Expected the Dialog text label")
    const range = document.createRange()
    range.selectNodeContents(text)
    const bounds = range.getBoundingClientRect()
    const box = element.getBoundingClientRect()
    const style = getComputedStyle(element)
    return {
      leftGap: bounds.left - box.left - Number.parseFloat(style.paddingLeft),
      rightGap: box.right - Number.parseFloat(style.paddingRight) - bounds.right,
    }
  })

// Mutation-Probe: replace Dialog's logical alignment with left; painted Arabic text no longer meets the RTL leading edge.
test.describe("Dialog reading direction", { tag: "@browser-matrix" }, () => {
  for (const theme of ["light", "dark"] as const)
    for (const width of [320, 1280])
      for (const initialDirection of ["ltr", "rtl"] as const)
        for (const content of ["body", "title-only"] as const) {
          test(`${initialDirection} ${content}, ${theme}, ${width}px`, async ({ page }, testInfo) => {
            await page.emulateMedia({ reducedMotion: "reduce", colorScheme: theme })
            await page.setViewportSize({ width, height: 900 })
            await page.goto(`${STORY}&globals=labTheme:${theme}`)
            await page.getByTestId("dialog-outer-direction").evaluate((node, direction) => {
              node.setAttribute("dir", direction === "rtl" ? "ltr" : "rtl")
            }, initialDirection)
            const trigger = page.getByRole("button", { name: `Open ${initialDirection} ${content}`, exact: true })
            await trigger.focus()
            await trigger.press("Enter")
            const dialog = page.getByRole("dialog")
            await expect(dialog).toBeVisible()
            await expect(dialog).toHaveCSS("color-scheme", theme)
            expect(await dialog.evaluate((node) => node.closest(".lq-overlay")?.parentElement === document.body)).toBe(
              true,
            )
            const draft = page.getByRole("textbox", { name: "Draft name", exact: true })
            if (content === "body") {
              await draft.fill("مسودة draft")
              await draft.evaluate((node) => node.setAttribute("data-original-input", "true"))
            }
            const check = async (direction: "ltr" | "rtl") => {
              await expect(dialog).toHaveCSS("direction", direction)
              const header = dialog.locator(".lq-dialog-header")
              if (content === "title-only") {
                const position = await textPosition(header)
                expect(Math.abs(position.leftGap - position.rightGap)).toBeLessThan(2)
                await expect(dialog.locator(".lq-dialog-body")).toHaveCount(0)
              } else {
                for (const slot of [header, dialog.locator(".lq-dialog-body")]) {
                  await expect
                    .poll(async () => {
                      const position = await textPosition(slot)
                      return Math.abs(direction === "rtl" ? position.rightGap : position.leftGap)
                    })
                    .toBeLessThan(2)
                }
                await expect(draft).toHaveAttribute("data-original-input", "true")
                await expect(draft).toHaveValue("مسودة draft")
              }
              const box = await dialog.boundingBox()
              if (!box) throw new Error("Expected visible card geometry")
              expect(box.x).toBeGreaterThanOrEqual(0)
              expect(box.x + box.width).toBeLessThanOrEqual(width)
            }
            await check(initialDirection)
            await page.screenshot({ path: testInfo.outputPath("initial-direction.png") })
            await page.getByRole("button", { name: "Switch direction", exact: true }).click()
            await check(initialDirection === "rtl" ? "ltr" : "rtl")
            await page.getByRole("button", { name: "Switch direction", exact: true }).click()
            await check(initialDirection)
            await page.getByRole("button", { name: "Close dialog", exact: true }).click()
            await expect(dialog).toHaveCount(0)
            await expect(trigger).toBeFocused()
          })
        }
})
