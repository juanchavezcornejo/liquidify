import { expect, type Locator, test } from "@playwright/test"

const FORMS = "/iframe.html?id=regression-segmentedcontrol--pointer-and-forms&viewMode=story"
const REFLOW = "/iframe.html?id=regression-segmentedcontrol--reflow&viewMode=story"
const matrix = ["@browser-matrix"]
test("SegmentedControl completes nonactive pointer release outside before the next tap", { tag: matrix }, async ({
  page,
}) => {
  await page.goto(FORMS)
  const group = page.getByRole("radiogroup", { name: "Period" })
  await expect(group.getByRole("radio", { name: "week" })).toBeChecked()
  const rect = await group.locator("label").first().boundingBox()
  if (!rect) throw new Error("Missing active fixture")
  await page.mouse.move(rect.x + rect.width / 2, rect.y + rect.height / 2)
  await page.mouse.down()
  await page.mouse.move(2, 2)
  await page.mouse.up()
  await group.getByText("month", { exact: true }).click()
  await expect(group.getByRole("radio", { name: "month" })).toBeChecked()
  await expect(page.getByLabel("Changes", { exact: true })).toHaveText("day,month")
})
for (const controlled of [false, true])
  for (const method of ["Reset period", "Reset through API"]) {
    test(`SegmentedControl native reset reconciles ${controlled ? "controlled" : "uncontrolled"} state via ${method}`, {
      tag: matrix,
    }, async ({ page }) => {
      await page.goto(FORMS)
      if (controlled) await page.getByLabel("Controlled fixture", { exact: true }).check()
      const group = page.getByRole("radiogroup", { name: "Period" })
      if (controlled) await page.getByRole("button", { name: "Parent month", exact: true }).click()
      else await group.getByText("month", { exact: true }).click()
      await expect(group.getByRole("radio", { name: "month" })).toBeChecked()
      await page.getByRole("button", { name: method, exact: true }).click()
      const selected = controlled ? "month" : "week"
      await expect(group.getByRole("radio", { name: selected })).toBeChecked()
      await expect(group.getByRole("radio", { name: selected })).toHaveAttribute("aria-checked", "true")
      await expect(group.locator("label[data-selected]")).toHaveText(selected)
      await expect(page.getByLabel("Changes", { exact: true })).toHaveText(controlled ? "" : "month")
    })
  }
test("SegmentedControl leaves a cancelled reset unchanged", { tag: matrix }, async ({ page }) => {
  await page.goto(FORMS)
  await page.getByLabel("Cancel reset", { exact: true }).check()
  const group = page.getByRole("radiogroup", { name: "Period" })
  await group.getByText("month", { exact: true }).click()
  await page.getByRole("button", { name: "Reset period", exact: true }).click()
  await expect(group.getByRole("radio", { name: "month" })).toBeChecked()
  await expect(page.getByLabel("Changes", { exact: true })).toHaveText("month")
})
for (const theme of ["light", "dark"] as const)
  for (const mode of ["normal", "os", "app", "forced"] as const) {
    test(`SegmentedControl reflow ${theme} ${mode}`, { tag: matrix }, async ({ page }, testInfo) => {
      await page.setViewportSize({ width: 320, height: 900 })
      await page.emulateMedia({
        colorScheme: theme,
        contrast: mode === "os" ? "more" : "no-preference",
        forcedColors: mode === "forced" ? "active" : "none",
      })
      await page.goto(`${REFLOW}&globals=labTheme:${theme};labContrast:${mode === "app" ? "on" : "auto"}`)
      const groups = page.getByRole("radiogroup")
      await expect(groups).toHaveCount(10)
      if (mode === "app") await expect(groups.first()).toHaveAttribute("data-glass-contrast", "on")
      const read = () =>
        groups.evaluateAll((elements) =>
          elements.map((group) => {
            const rect = group.getBoundingClientRect(),
              texts = [...group.querySelectorAll<HTMLElement>(".lq-text")],
              labels = [...group.querySelectorAll("label")]
            const indicator = group.querySelector<HTMLElement>(".lq-segmented-control-indicator")
            if (indicator === null) throw new Error("Missing indicator")
            const pill = indicator.getBoundingClientRect()
            return {
              name: group.getAttribute("aria-label"),
              root: rect.toJSON(),
              scrollWidth: group.scrollWidth,
              pad: parseFloat(getComputedStyle(indicator).left),
              pill: pill.toJSON(),
              direction: getComputedStyle(group).direction,
              text: texts.map((text, i) => {
                const label = labels[i]
                if (label === undefined) throw new Error("Missing label column")
                return {
                  text: text.textContent,
                  rect: text.getBoundingClientRect().toJSON(),
                  scrollWidth: text.scrollWidth,
                  column: label.getBoundingClientRect().toJSON(),
                }
              }),
            }
          }),
        )
      for (const enlarged of [false, true]) {
        if (enlarged)
          await page.addStyleTag({
            content: ".lq-segmented-control .lq-text { font-size: calc(var(--lq-font-size-body) * 2); }",
          })
        for (const dir of ["ltr", "rtl"]) {
          await page.locator("main").evaluate((el, direction) => el.setAttribute("dir", direction), dir)
          await testInfo.attach(`${dir}-${enlarged ? "200" : "100"}-initial`, {
            body: JSON.stringify(await read(), null, 2),
            contentType: "application/json",
          })
          await expect
            .poll(async () => (await read()).every((row) => row.pill.height >= row.root.height - 2 * row.pad - 1))
            .toBe(true)
          const geometry = await read()
          for (const row of geometry) {
            expect(row.root.width, row.name ?? "SegmentedControl").toBeLessThanOrEqual(320)
            expect(row.scrollWidth, row.name ?? "SegmentedControl").toBeLessThanOrEqual(row.root.width + 1)
            for (const text of row.text) {
              expect(text.rect.left, `${row.name} ${text.text}`).toBeGreaterThanOrEqual(text.column.left - 1)
              expect(text.rect.right, `${row.name} ${text.text}`).toBeLessThanOrEqual(text.column.right + 1)
              expect(text.scrollWidth).toBeLessThanOrEqual(text.rect.width + 1)
              expect(text.rect.top).toBeGreaterThanOrEqual(row.root.top)
              expect(text.rect.bottom).toBeLessThanOrEqual(row.root.bottom)
            }
          }
          await testInfo.attach(`${dir}-${enlarged ? "200" : "100"}-geometry`, {
            body: JSON.stringify(geometry, null, 2),
            contentType: "application/json",
          })
        }
      }
      await groups.first().getByRole("radio").first().focus()
      await page.keyboard.press("End")
      await expect(groups.first().getByRole("radio").last()).toBeFocused()
      await expect(groups.first().getByRole("radio").last()).toBeChecked()
      await expect
        .poll(() =>
          groups.first().evaluate((group) => {
            const selected = group.querySelector("label[data-selected]")?.getBoundingClientRect(),
              pill = group.querySelector(".lq-segmented-control-indicator")?.getBoundingClientRect()
            return selected && pill ? Math.abs(pill.x + pill.width / 2 - selected.x - selected.width / 2) : Infinity
          }),
        )
        .toBeLessThan(1)
      await testInfo.attach("expanded-labels", {
        body: await page.screenshot({ fullPage: true }),
        contentType: "image/png",
      })
    })
  }

test("SegmentedControl preserves short-label geometry and bounds indicator overflow after resize", {
  tag: matrix,
}, async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto("/iframe.html?id=regression-segmentedcontrol--short-labels&viewMode=story")
  const groups = page.getByRole("radiogroup")
  await expect(groups).toHaveCount(10)
  const geometry = await groups.evaluateAll((elements) =>
    elements.map((group) => ({
      name: group.getAttribute("aria-label"),
      width: group.getBoundingClientRect().width,
      height: group.getBoundingClientRect().height,
    })),
  )
  for (const row of geometry) {
    const size = row.name?.split(" ").at(-1)
    expect(row.height).toBe(
      ({ mini: 44, small: 32, regular: 40, large: 48, xlarge: 56 } as Record<string, number>)[size ?? ""],
    )
    if (row.name?.includes(" fit ")) {
      const naturalWidth = geometry.find((item) => item.name === "Reflow fit regular")?.width
      expect(row.width).toBeCloseTo(size === "xlarge" ? 225.6 : (naturalWidth ?? 0), 0)
    }
  }
  await page.setViewportSize({ width: 320, height: 900 })
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
  await expect
    .poll(() =>
      groups.evaluateAll((elements) =>
        elements.every((group) => {
          const root = group.getBoundingClientRect(),
            pill = group.querySelector(".lq-segmented-control-indicator")?.getBoundingClientRect()
          return pill !== undefined && pill.left >= root.left && pill.right <= root.right
        }),
      ),
    )
    .toBe(true)
  for (const row of await groups.evaluateAll((elements) =>
    elements.map((group) => {
      const root = group.getBoundingClientRect(),
        pill = group.querySelector(".lq-segmented-control-indicator")?.getBoundingClientRect()
      return { root: root.toJSON(), pill: pill?.toJSON() }
    }),
  )) {
    expect(row.root.width).toBeLessThanOrEqual(320)
    expect(row.pill?.left).toBeGreaterThanOrEqual(row.root.left)
    expect(row.pill?.right).toBeLessThanOrEqual(row.root.right)
  }
})

const expectCoherent = async (group: Locator, value: string | null) => {
  await expect
    .poll(() =>
      group
        .locator("input")
        .evaluateAll((inputs) =>
          inputs
            .filter((input) => (input as HTMLInputElement).checked)
            .map((input) => (input as HTMLInputElement).value),
        ),
    )
    .toEqual(value === null ? [] : [value])
  for (const input of await group.locator("input").all()) {
    expect(await input.getAttribute("aria-checked")).toBe(String(await input.isChecked()))
  }
  const pill = group.locator(".lq-segmented-control-indicator")
  if (value === null) await expect(pill).toHaveCSS("opacity", "0")
  else {
    await expect(group.locator("label[data-selected]")).toHaveText(value)
    await expect
      .poll(async () => {
        const selected = await group.locator("label[data-selected]").boundingBox(),
          indicator = await pill.boundingBox()
        return selected && indicator
          ? Math.abs(indicator.x + indicator.width / 2 - selected.x - selected.width / 2)
          : Infinity
      })
      .toBeLessThan(1)
  }
}
for (const completion of ["cancel", "disable", "unmount"] as const) {
  test(`SegmentedControl cleans a nonactive pointer on ${completion}`, { tag: matrix }, async ({ page }) => {
    await page.goto(FORMS)
    const group = page.getByRole("radiogroup", { name: "Period" })
    const rect = await group.boundingBox()
    if (!rect) throw new Error("Missing control")
    await group.dispatchEvent("pointerdown", { pointerId: 17, button: 0, clientX: rect.x + rect.width / 6 })
    await page.locator("body").dispatchEvent("pointerup", { pointerId: 18 })
    await group.dispatchEvent("pointerdown", { pointerId: 18, button: 0, clientX: rect.x + (rect.width * 5) / 6 })
    await expect(page.getByLabel("Changes", { exact: true })).toHaveText("day")
    if (completion === "cancel") await page.locator("body").dispatchEvent("pointercancel", { pointerId: 17 })
    if (completion === "disable") {
      await page.getByLabel("Disable control", { exact: true }).check()
      await page.getByLabel("Disable control", { exact: true }).uncheck()
    }
    if (completion === "unmount") {
      await page.getByLabel("Mount control", { exact: true }).uncheck()
      await page.getByLabel("Mount control", { exact: true }).check()
    }
    await page.locator("body").dispatchEvent("pointerup", { pointerId: 17 })
    await group.getByText("month", { exact: true }).click()
    await expectCoherent(group, "month")
    await expect(page.getByLabel("Changes", { exact: true })).toHaveText("day,month")
  })
}
for (const seed of ["Invalid seed", "Remove seed"] as const) {
  test(`SegmentedControl resets ${seed} without selecting a replacement`, { tag: matrix }, async ({ page }) => {
    await page.goto(FORMS)
    await page.getByLabel(seed, { exact: true }).check()
    const group = page.getByRole("radiogroup", { name: "Period" })
    await group.getByText("month", { exact: true }).click()
    await page.getByRole("button", { name: "Reset through API", exact: true }).click()
    await expectCoherent(group, null)
    await expect(page.getByLabel("Changes", { exact: true })).toHaveText("month")
  })
}
for (const controlled of [false, true]) {
  test(`SegmentedControl cancels work when resetting an active gesture (${controlled ? "controlled" : "uncontrolled"})`, {
    tag: matrix,
  }, async ({ page }) => {
    await page.goto(FORMS)
    if (controlled) await page.getByLabel("Controlled fixture", { exact: true }).check()
    const group = page.getByRole("radiogroup", { name: "Period" }),
      rect = await group.locator("label[data-selected]").boundingBox()
    if (!rect) throw new Error("Missing active segment")
    await page.mouse.move(rect.x + rect.width / 2, rect.y + rect.height / 2)
    await page.mouse.down()
    await page.mouse.move(rect.x + rect.width * 1.6, rect.y + rect.height / 2)
    await group.evaluate((el) => el.querySelector("input")?.form?.reset())
    await expectCoherent(group, controlled ? "month" : "week")
    await page.mouse.up()
    await expect(page.getByLabel("Changes", { exact: true })).toHaveText("month")
    await group.getByText("day", { exact: true }).click()
    await expectCoherent(group, "day")
    await expect(page.getByLabel("Changes", { exact: true })).toHaveText("month,day")
  })
}
test("SegmentedControl reconciles the parent's value changed by native onReset", { tag: matrix }, async ({ page }) => {
  await page.goto(FORMS)
  await page.getByLabel("Controlled fixture", { exact: true }).check()
  await page.getByLabel("Parent day on reset", { exact: true }).check()
  await page.getByRole("button", { name: "Parent month", exact: true }).click()
  await page.getByRole("button", { name: "Reset period", exact: true }).click()
  await expectCoherent(page.getByRole("radiogroup", { name: "Period" }), "day")
  await expect(page.getByLabel("Parent value", { exact: true })).toHaveText("day")
  await expect(page.getByLabel("Changes", { exact: true })).toHaveText("")
})
