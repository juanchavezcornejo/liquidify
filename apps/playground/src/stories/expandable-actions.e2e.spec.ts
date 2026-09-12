import { expect, type Locator, test } from "@playwright/test"

const triggerIn = (group: Locator) => group.locator('[data-glass-morph-item="trigger"] button')
const actionsIn = (group: Locator) => group.locator(".lq-expandable-actions-content button")
const settled = (group: Locator) => expect(group).toHaveAttribute("data-morph-animating", "false")

for (const side of ["top", "bottom"] as const) {
  for (const arrangement of ["stack", "row"] as const) {
    for (const actionCount of [2, 3]) {
      test(`${side} ${arrangement} ${actionCount} actions split and absorb @browser-matrix`, async ({
        page,
        browserName,
      }) => {
        await page.setViewportSize({ width: 390, height: 844 })
        await page.goto(
          `/iframe.html?id=motion-mitosis--expandable-actions&viewMode=story&args=side:${side};arrangement:${arrangement};actionCount:${actionCount}`,
        )
        const group = page.getByRole("group", { name: `${side} ${arrangement} actions`, exact: true })
        const trigger = triggerIn(group)
        await settled(group)
        const before = await trigger.boundingBox()
        if (!before) throw new Error("Missing trigger")
        await trigger.focus()
        await trigger.press("Enter")
        await expect(trigger).toBeFocused()
        await settled(group)
        await expect(actionsIn(group)).toHaveCount(actionCount)
        const after = await trigger.boundingBox()
        if (!after) throw new Error("Missing expanded trigger")
        expect(Math.abs(after.x - before.x)).toBeLessThan(1)
        expect(Math.abs(after.y - before.y)).toBeLessThan(1)
        const bounds = await actionsIn(group).evaluateAll((nodes) =>
          nodes.map((node) => {
            const r = node.getBoundingClientRect()
            return { x: r.x, y: r.y, right: r.right, bottom: r.bottom }
          }),
        )
        for (const r of bounds) {
          expect(r.x).toBeGreaterThanOrEqual(0)
          expect(r.right).toBeLessThanOrEqual(390)
          if (side === "top") expect(r.bottom).toBeLessThan(before.y)
          else expect(r.y).toBeGreaterThan(before.y + before.height)
        }
        for (let i = 1; i < bounds.length; i++) {
          const current = bounds[i]
          const previous = bounds[i - 1]
          const first = bounds[0]
          if (!current || !previous || !first) throw new Error("Missing action bounds")
          if (arrangement === "stack") {
            expect(current.y - previous.bottom).toBeGreaterThan(16)
            expect(Math.abs(current.x - first.x)).toBeLessThan(1)
          } else {
            expect(current.x - previous.right).toBeGreaterThan(16)
            expect(Math.abs(current.y - first.y)).toBeLessThan(1)
          }
        }
        // Visual DOM order is also keyboard order, including upward disclosures.
        // WebKit on macOS uses Option+Tab to include buttons in native navigation.
        const tab = browserName === "webkit" ? "Alt+Tab" : "Tab"
        const backTab = browserName === "webkit" ? "Alt+Shift+Tab" : "Shift+Tab"
        await trigger.press(side === "top" ? backTab : tab)
        await expect(side === "top" ? actionsIn(group).last() : actionsIn(group).first()).toBeFocused()
        await actionsIn(group).first().click()
        await expect(page.getByRole("status")).toHaveText("Save selected · 1 action")
        await expect(trigger).toBeFocused()
        await expect(trigger).toHaveAttribute("aria-expanded", "false")
        await expect(
          group.locator('.lq-expandable-actions-content [data-morph-present="false"]').first(),
        ).toHaveAttribute("inert")
        await settled(group)
        await expect(group.getByRole("button")).toHaveCount(1)
        await trigger.press(tab)
        expect(await page.evaluate(() => !!document.activeElement?.closest(".lq-expandable-actions-content"))).toBe(
          false,
        )
        const closed = await trigger.boundingBox()
        if (!closed) throw new Error("Missing collapsed trigger")
        expect(Math.abs(closed.y - before.y)).toBeLessThan(1)
      })
    }
  }
}

test("Escape, outside clicks, reversal, and reduced motion @browser-matrix", async ({ page }) => {
  await page.goto("/iframe.html?id=motion-mitosis--expandable-actions&viewMode=story")
  const group = page.getByRole("group", { name: "top stack actions", exact: true })
  const trigger = triggerIn(group)
  await trigger.click()
  await settled(group)
  await page.getByRole("heading", { name: "Actions that emerge." }).click()
  await expect(trigger).toHaveAttribute("aria-expanded", "true")
  const action = actionsIn(group).first()
  await action.focus()
  await action.evaluate((node) => node.addEventListener("keydown", (event) => event.preventDefault(), { once: true }))
  await action.press("Escape")
  await expect(trigger).toHaveAttribute("aria-expanded", "true")
  await action.dispatchEvent("keydown", { key: "Escape", isComposing: true })
  await expect(trigger).toHaveAttribute("aria-expanded", "true")
  await action.press("Escape")
  await expect(trigger).toBeFocused()
  await settled(group)
  await trigger.click()
  await settled(group)
  await action.evaluate((node) => {
    node.setAttribute("data-original", "true")
  })
  await trigger.evaluate((node: HTMLButtonElement) => {
    node.click()
    setTimeout(() => node.click(), 70)
  })
  await expect(trigger).toHaveAttribute("aria-expanded", "true")
  await settled(group)
  await expect(action).toHaveAttribute("data-original", "true")
  await page.emulateMedia({ reducedMotion: "reduce" })
  await trigger.click()
  await settled(group)
  await expect(group.getByRole("button")).toHaveCount(1)
  await trigger.click()
  await settled(group)
  await expect(action).toBeVisible()
})

test("comparison instances are independent in RTL and light/dark @browser-matrix", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 1000 })
  await page.goto(
    "/iframe.html?id=motion-mitosis--expandable-actions-comparison&viewMode=story&globals=labTheme:system",
  )
  await page.locator("html").evaluate((node) => node.setAttribute("dir", "rtl"))
  const groups = page.getByRole("group", { name: /^(top|bottom) (stack|row) actions$/ })
  await expect(groups).toHaveCount(4)
  const ids = await groups
    .locator("button[aria-controls]")
    .evaluateAll((nodes) => nodes.map((node) => node.getAttribute("aria-controls")))
  expect(new Set(ids).size).toBe(4)
  for (const theme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme: theme })
    for (let i = 0; i < 4; i++) {
      const group = groups.nth(i)
      await triggerIn(group).click()
      await settled(group)
      await expect(actionsIn(group).first()).toBeVisible()
    }
    await page.screenshot({ path: test.info().outputPath(`expandable-actions-${theme}-rtl.png`), fullPage: true })
    await actionsIn(groups.first()).first().click()
    await settled(groups.first())
    for (let i = 1; i < 4; i++) {
      await expect(triggerIn(groups.nth(i))).toHaveAttribute("aria-expanded", "true")
      await triggerIn(groups.nth(i)).click()
      await settled(groups.nth(i))
    }
  }
})

test("motion frames keep the trigger anchored on a narrow viewport @browser-matrix", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 760 })
  for (const arrangement of ["stack", "row"]) {
    await page.goto(`/iframe.html?id=motion-mitosis--expandable-actions&viewMode=story&args=arrangement:${arrangement}`)
    const group = page.getByRole("group", { name: `top ${arrangement} actions`, exact: true })
    await settled(group)
    for (const phase of ["opening", "closing"]) {
      const sampling = group.evaluate(async (root) => {
        const trigger = root.querySelector<HTMLButtonElement>('[data-glass-morph-item="trigger"] button')
        if (!trigger) throw new Error("Missing trigger")
        const origin = trigger.getBoundingClientRect()
        const samples: { x: number; y: number; path: string }[] = []
        trigger.click()
        for (let i = 0; i < 120; i++) {
          await new Promise(requestAnimationFrame)
          const r = trigger.getBoundingClientRect()
          samples.push({
            // Preserve Button's native activation swell; its center stays anchored.
            x: r.x + r.width / 2 - (origin.x + origin.width / 2),
            y: r.y + r.height / 2 - (origin.y + origin.height / 2),
            path: root.querySelector("clipPath path")?.getAttribute("d") ?? "",
          })
          if (i > 1 && root.getAttribute("data-morph-animating") === "false") break
        }
        return samples
      })
      await expect(group).toHaveAttribute("data-morph-animating", "true")
      await page.screenshot({ path: test.info().outputPath(`${arrangement}-${phase}.png`) })
      const samples = await sampling
      expect(new Set(samples.map((frame) => frame.path)).size).toBeGreaterThan(2)
      expect(Math.max(...samples.map((frame) => Math.abs(frame.x)))).toBeLessThan(1)
      expect(Math.max(...samples.map((frame) => Math.abs(frame.y)))).toBeLessThan(1)
      await settled(group)
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
    }
  }
})
