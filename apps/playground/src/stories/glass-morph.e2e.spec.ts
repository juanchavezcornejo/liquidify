import { expect, type Page, test } from "@playwright/test"

for (const side of ["top", "bottom"] as const) {
  test(`${side} expansion preserves fields, nested glass and the trigger anchor @browser-matrix`, async ({ page }) => {
    await page.setViewportSize({ width: 1000, height: 1000 })
    await page.goto("/iframe.html?id=motion-mitosis--surfaces&viewMode=story")
    const group = page.getByRole("group", { name: `${side} expansion`, exact: true })
    const trigger = group.locator('[data-glass-morph-item="trigger"] button')
    const before = await trigger.boundingBox()
    if (!before) throw new Error("Missing trigger bounds")
    await page.mouse.click(before.x + before.width / 2, before.y + before.height / 2)
    await expect(group).toHaveAttribute("data-morph-animating", "false")
    const after = await trigger.boundingBox()
    expect(Math.abs((after?.y ?? 0) - (before?.y ?? 0))).toBeLessThan(1)
    const field = page.getByRole("textbox", { name: `${side} search`, exact: true })
    await field.fill("A draft to preserve")
    await field.evaluate((node: HTMLInputElement) => {
      node.setSelectionRange(2, 7)
      node.dataset.originalNode = "true"
    })
    // The input is still native; only its material shell is enrolled.
    await expect(field).not.toHaveAttribute("data-glass-morph-surface")
    await expect(group.locator('[data-glass-morph-item="search"] .lq-text-field-shell')).toHaveAttribute(
      "data-glass-morph-surface",
      "shared",
    )
    const panel = group.locator(".lq-panel")
    await expect(panel).toHaveAttribute("data-glass-morph-surface", "shared")
    const nested = panel.locator(".lq-text-field-shell")
    await expect(nested).not.toHaveAttribute("data-glass-morph-surface")
    expect(await nested.evaluate((node) => getComputedStyle(node).backdropFilter)).not.toBe("none")
    // Native click avoids moving focus first, exercising the recovery contract.
    await trigger.evaluate((node: HTMLButtonElement) => node.click())
    await expect(trigger).toBeFocused()
    await expect(group.locator('[data-glass-morph-item="search"]')).toHaveAttribute("inert")
    await expect(group).toHaveAttribute("data-morph-animating", "false")
    await expect(field).toBeHidden()
    await trigger.click()
    await expect(group).toHaveAttribute("data-morph-animating", "false")
    await expect(field).toHaveValue("A draft to preserve")
    await expect(field).toHaveAttribute("data-original-node", "true")
    expect(await field.evaluate((node: HTMLInputElement) => [node.selectionStart, node.selectionEnd])).toEqual([2, 7])
    const final = await trigger.boundingBox()
    expect(Math.abs((final?.y ?? 0) - (before?.y ?? 0))).toBeLessThan(1)
    await page.screenshot({ path: test.info().outputPath(`${side}-surfaces.png`) })
    const title = page.getByRole("textbox", { name: `${side} title`, exact: true })
    await title.fill("Keep this title")
    await title.press("Escape")
    await expect(trigger).toBeFocused()
    await expect(trigger).toHaveAttribute("aria-expanded", "false")
  })
}

test("surface exits reverse without losing input state and reduced motion completes immediately @browser-matrix", async ({
  page,
}) => {
  await page.goto("/iframe.html?id=motion-mitosis--surfaces&viewMode=story")
  const group = page.getByRole("group", { name: "top expansion", exact: true })
  const trigger = group.locator('[data-glass-morph-item="trigger"] button')
  await trigger.click()
  await expect(group).toHaveAttribute("data-morph-animating", "false")
  const field = page.getByRole("textbox", { name: "top search", exact: true })
  await field.fill("Reverse me")
  await trigger.evaluate((node: HTMLButtonElement) => {
    node.click()
    setTimeout(() => node.click(), 70)
  })
  await expect(trigger).toHaveAttribute("aria-expanded", "true")
  await expect(group).toHaveAttribute("data-morph-animating", "false")
  await expect(field).toHaveValue("Reverse me")
  await page.emulateMedia({ reducedMotion: "reduce" })
  await trigger.click()
  await expect(group).toHaveAttribute("data-morph-animating", "false")
  await expect(field).toBeHidden()
  await trigger.click()
  await expect(group).toHaveAttribute("data-morph-animating", "false")
  await expect(field).toHaveValue("Reverse me")
})

test("shared material splits, unites, compacts, and reverses without replacing controls @browser-matrix", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto("/iframe.html?id=motion-mitosis--playground&viewMode=story")
  const group = page.getByRole("group", { name: "Library actions" })
  const path = group.locator("clipPath path")
  await expect(path).toHaveAttribute("d", /M/)
  await expect(group).toHaveAttribute("data-morph-animating", "false")
  const separated = await path.getAttribute("d")
  await page.getByRole("button", { name: "Save", exact: true }).click()
  await page.getByRole("button", { name: "united", exact: true }).click()
  await expect(group).toHaveAttribute("data-morph-animating", "true")
  await page.screenshot({ path: test.info().outputPath("uniting.png") })
  await expect(group).toHaveAttribute("data-morph-animating", "false")
  expect(await path.getAttribute("d")).not.toBe(separated)
  await page.screenshot({ path: test.info().outputPath("united.png") })
  await page.getByRole("button", { name: "compact", exact: true }).click()
  await expect(page.getByRole("button", { name: "Save", exact: true })).not.toBeVisible()
  await page.getByRole("button", { name: "Expand actions" }).click()
  await expect(group).toHaveAttribute("data-morph-animating", "false")
  await expect(page.getByRole("button", { name: "Save", exact: true })).toHaveAttribute("aria-pressed", "true")
  expect(await path.getAttribute("d")).toBe(separated)
  await page.screenshot({ path: test.info().outputPath("separated.png") })
})

test("reduced motion snaps geometry and keeps the compact control keyboard accessible @browser-matrix", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce", colorScheme: "dark" })
  await page.goto("/iframe.html?id=motion-mitosis--playground&viewMode=story&globals=labTheme:dark")
  const group = page.getByRole("group", { name: "Library actions" })
  await page.getByRole("button", { name: "compact", exact: true }).click()
  await expect(group).toHaveAttribute("data-morph-animating", "false")
  const restore = page.getByRole("button", { name: "Expand actions" })
  await restore.focus()
  await expect(restore).toBeFocused()
  await page.keyboard.press("Enter")
  await expect(page.getByRole("button", { name: "Search", exact: true })).toBeVisible()
  await expect(page.getByRole("button", { name: "Search", exact: true })).toBeFocused()
  await expect(group).toHaveAttribute("data-morph-animating", "false")
})

async function sampleMorph(page: Page, arrangement: string) {
  return page.getByRole("button", { name: arrangement, exact: true }).evaluate(async (node: HTMLButtonElement) => {
    const root = document.querySelector<HTMLElement>('[aria-label="Library actions"]')
    const path = root?.querySelector<SVGPathElement>("clipPath path")
    const context = document.createElement("canvas").getContext("2d")
    if (!root || !path || !context) throw new Error("Missing morph geometry")
    // Firefox reports an empty bbox for paths inside clipPath. Measure an
    // invisible copy in a regular SVG without changing the rendered material.
    const probe = document.createElementNS("http://www.w3.org/2000/svg", "svg")
    const outline = document.createElementNS(probe.namespaceURI, "path") as SVGPathElement
    probe.style.cssText = "position:fixed;width:1px;height:1px;opacity:0;pointer-events:none"
    probe.append(outline)
    document.body.append(probe)
    const bounds = () => {
      outline.setAttribute("d", path.getAttribute("d") ?? "")
      return outline.getBBox()
    }
    const heights = [bounds().height]
    let gaps = 0
    let frames = 0
    try {
      node.click()
      for (; frames < 180; frames++) {
        await new Promise(requestAnimationFrame)
        const box = bounds()
        heights.push(box.height)
        const silhouette = new Path2D(path.getAttribute("d") ?? "")
        for (let sample = 0; sample <= 10; sample++) {
          const x = box.x + box.height / 2 + ((box.width - box.height) * sample) / 10
          if (!context.isPointInPath(silhouette, x, box.y + 1)) gaps++
        }
        if (root.dataset.morphAnimating === "false" && frames > 1) break
      }
      return { heights, gaps, frames }
    } finally {
      probe.remove()
    }
  })
}

test("compact transitions preserve full material height through splitting and fusion @browser-matrix", async ({
  page,
}) => {
  await page.goto("/iframe.html?id=motion-mitosis--playground&viewMode=story")
  const group = page.getByRole("group", { name: "Library actions" })
  await expect(group).toHaveAttribute("data-morph-animating", "false")
  for (const arrangement of ["compact", "united", "compact", "separated"]) {
    const { heights } = await sampleMorph(page, arrangement)
    expect(heights.length).toBeGreaterThan(3)
    const baseline = heights[0] ?? 0
    expect(baseline).toBeGreaterThan(0)
    expect(Math.min(...heights)).toBeGreaterThanOrEqual(baseline - 0.2)
    expect(Math.max(...heights)).toBeLessThanOrEqual(baseline + 0.2)
    await expect(group).toHaveAttribute("data-morph-animating", "false")
  }
})

test("compact and united keep a continuous capsule throughout fusion @browser-matrix", async ({ page }) => {
  await page.goto("/iframe.html?id=motion-mitosis--playground&viewMode=story")
  const group = page.getByRole("group", { name: "Library actions" })
  await page.getByRole("button", { name: "compact", exact: true }).click()
  await expect(group).toHaveAttribute("data-morph-animating", "false")
  for (const arrangement of ["united", "compact"]) {
    const result = await sampleMorph(page, arrangement)
    // The flat top between the round endcaps must never become scalloped.
    expect(result.gaps).toBe(0)
    expect(result.frames).toBeLessThan(180)
  }
})
