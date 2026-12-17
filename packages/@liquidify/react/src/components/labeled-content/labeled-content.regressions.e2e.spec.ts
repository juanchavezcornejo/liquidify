import { expect, test } from "@playwright/test"

function required<T>(value: T | null | undefined): T {
  if (value == null) throw new Error("Expected regression fixture element")
  return value
}

const STORY = "/iframe.html?id=internal-labeledcontent-reflow--default&viewMode=story"
const MODES = ["normal", "os-increased", "app-increased", "forced-colors"] as const

// Mutation-Probe: removing wrap, slot bounds, or safe word breaking must fail
// actual geometry assertions; computed CSS alone is not a reflow guarantee.
test.describe("LabeledContent reflow", { tag: "@browser-matrix" }, () => {
  for (const theme of ["light", "dark"] as const) {
    for (const mode of MODES) {
      test(`${theme}, ${mode}: readable slots at narrow widths and enlarged text`, async ({ page }, testInfo) => {
        await page.emulateMedia({
          colorScheme: theme,
          contrast: mode === "os-increased" ? "more" : "no-preference",
          forcedColors: mode === "forced-colors" ? "active" : "none",
          reducedMotion: "reduce",
        })
        await page.setViewportSize({ width: 320, height: 1000 })
        await page.goto(
          `${STORY}&globals=labTheme:${theme};labContrast:${mode === "app-increased" ? "on" : "auto"};labBackground:none`,
        )
        const fixture = page.getByTestId("labeled-content-reflow")
        await expect(fixture).toBeVisible()
        if (mode === "app-increased") {
          await expect(fixture.getByText("Version", { exact: true })).toHaveAttribute("data-lq-contrast", "on")
        }
        const activation = await page.evaluate(() => ({
          contrast: matchMedia("(prefers-contrast: more)").matches,
          forced: matchMedia("(forced-colors: active)").matches,
        }))
        expect(activation).toEqual({ contrast: mode === "os-increased", forced: mode === "forced-colors" })
        const captures = []
        for (const width of [320, 1280]) {
          await page.setViewportSize({ width, height: 1000 })
          for (const textSize of [100, 200]) {
            await page.evaluate((size) => {
              document.documentElement.style.fontSize = `${size}%`
            }, textSize)
            await page.evaluate(() => document.fonts.ready)
            const geometry = await page.getByTestId("default-rows").evaluate((root) => ({
              documentWidth: document.documentElement.scrollWidth,
              rows: [...root.querySelectorAll<HTMLElement>(".lq-labeled-content")].map((row) => {
                const rect = (node: Element | undefined) => {
                  if (!node) throw new Error("Expected label and value slots")
                  const r = node.getBoundingClientRect(),
                    s = getComputedStyle(node)
                  return {
                    x: r.x,
                    right: r.right,
                    y: r.y,
                    bottom: r.bottom,
                    width: r.width,
                    height: r.height,
                    scroll: node.scrollWidth,
                    client: node.clientWidth,
                    text: node.textContent,
                    color: s.color,
                    background: s.backgroundColor,
                    border: s.borderColor,
                    outline: s.outlineColor,
                    direction: s.direction,
                  }
                }
                return { root: rect(row), label: rect(row.children[0]), value: rect(row.children[1]) }
              }),
            }))
            captures.push({ width, textSize, activation, geometry })
            expect(geometry.documentWidth).toBeLessThanOrEqual(width + 1)
            for (const { root, label, value } of geometry.rows) {
              for (const slot of [label, value]) {
                expect(slot.x, slot.text ?? "").toBeGreaterThanOrEqual(root.x - 1)
                expect(slot.right, slot.text ?? "").toBeLessThanOrEqual(root.right + 1)
                expect(slot.scroll, slot.text ?? "").toBeLessThanOrEqual(slot.client + 1)
              }
              const separatedVertically = value.y >= label.bottom - 1 || label.y >= value.bottom - 1
              const separatedHorizontally = value.x >= label.right - 1 || label.x >= value.right - 1
              expect(separatedVertically || separatedHorizontally).toBe(true)
            }
            const server = required(geometry.rows.find((row) => row.label.text === "Server"))
            expect(server.label.width).toBeGreaterThan(30)
            if (width === 320) expect(server.value.y).toBeGreaterThanOrEqual(server.label.bottom)
            const version = required(geometry.rows[0])
            if (width === 320 && textSize === 200) {
              expect(version.value.y).toBeGreaterThanOrEqual(version.label.bottom)
            } else {
              expect(Math.abs(version.label.y - version.value.y)).toBeLessThan(2)
            }
            expect(version.label.x).toBeLessThan(version.value.x)
            const rtl = required(geometry.rows.find((row) => row.label.text === "الإصدار"))
            expect(rtl.label.x).toBeGreaterThan(rtl.value.x)
            const nested = required(geometry.rows.find((row) => row.label.text === "Nested"))
            expect(nested.label.x).toBeLessThan(nested.value.x)
          }
        }
        await expect(fixture.getByRole("group", { name: "Rich label" }).locator("time")).toHaveAttribute(
          "datetime",
          "2026-07-07",
        )
        const overrides = page.getByTestId("wrap-overrides")
        expect(
          await overrides
            .getByRole("group", { name: "No wrap" })
            .locator(".lq-labeled-content-value .lq-text")
            .evaluate((el) => getComputedStyle(el).whiteSpace),
        ).toBe("nowrap")
        expect(
          await overrides
            .getByRole("group", { name: "Break words" })
            .locator(".lq-labeled-content-value .lq-text")
            .evaluate((el) => getComputedStyle(el).overflowWrap),
        ).toBe("break-word")
        for (const [name, expected] of [
          ["Balanced", "balance"],
          ["Pretty", "pretty"],
        ] as const) {
          const text = overrides.getByRole("group", { name }).locator(".lq-labeled-content-value .lq-text")
          await expect(text).toHaveAttribute("data-wrap", expected)
          const wrapping = await text.evaluate(
            (el, requested) => ({
              supported: CSS.supports("text-wrap", requested),
              actual: getComputedStyle(el).textWrap,
            }),
            expected,
          )
          // Firefox versions without pretty wrapping retain ordinary wrapping.
          expect(wrapping.actual).toContain(wrapping.supported ? expected : "wrap")
        }
        await testInfo.attach("computed-reflow.json", {
          body: JSON.stringify(captures, null, 2),
          contentType: "application/json",
        })
        await page.setViewportSize({ width: 320, height: 1000 })
        await testInfo.attach("enlarged-text.png", {
          body: await page.screenshot({ fullPage: true }),
          contentType: "image/png",
        })
      })
    }
  }

  test("rich child edits, keyed identity, focus and native form semantics survive layout updates", async ({ page }) => {
    await page.goto(STORY)
    const draft = page.getByRole("textbox", { name: "Draft a", exact: true })
    await draft.fill("caller draft")
    await draft.focus()
    const input = required(await draft.elementHandle())
    const group = page.getByRole("group", { name: "Editor a", exact: true })
    const labelId = required(await group.getAttribute("aria-labelledby"))
    // Programmatic clicks keep focus in the editing child while parent props change.
    await page.getByRole("button", { name: "Reorder", exact: true }).evaluate((el: HTMLButtonElement) => el.click())
    await page.getByRole("button", { name: "Rerender", exact: true }).evaluate((el: HTMLButtonElement) => el.click())
    await expect(page.getByTestId("revision")).toHaveText("1")
    await expect(draft).toHaveValue("caller draft")
    await expect(draft).toBeFocused()
    expect(await draft.evaluate((el, original) => el === original, input)).toBe(true)
    await expect(group).toHaveAttribute("aria-labelledby", labelId)
    await page.setViewportSize({ width: 320, height: 1000 })
    await page.evaluate(() => {
      document.documentElement.style.fontSize = "200%"
    })
    await expect(draft).toHaveValue("caller draft")
    await expect(draft).toBeFocused()
    await page.getByRole("textbox", { name: "Form draft", exact: true }).fill("edited")
    await page.getByRole("textbox", { name: "Form draft", exact: true }).press("Enter")
    await expect(page.getByTestId("submits")).toHaveText("1")
    await page.getByRole("button", { name: "Reset", exact: true }).click()
    await expect(page.getByRole("textbox", { name: "Form draft", exact: true })).toHaveValue("original")
    await draft.focus()
    await page.getByRole("button", { name: "Toggle rows", exact: true }).evaluate((el: HTMLButtonElement) => el.click())
    await expect(page.getByTestId("draft-rows").getByRole("group")).toHaveCount(0)
    expect(await input.evaluate((el) => el.isConnected)).toBe(false)
    await page.getByRole("button", { name: "Toggle rows", exact: true }).click()
    await expect(page.getByRole("textbox", { name: "Draft a", exact: true })).toHaveValue("a")
  })
})
