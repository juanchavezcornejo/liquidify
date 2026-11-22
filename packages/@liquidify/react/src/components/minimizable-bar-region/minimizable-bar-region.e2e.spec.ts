import { expect, test } from "@playwright/test"
import { expectForcedColorsFocusRing } from "../../test-utils/forced-colors"

test("MinimizableBarRegion is usable through its public composition @browser-matrix", async ({ page }) => {
  await page.goto("/iframe.html?id=controls-minimizablebarregion--default&viewMode=story")
  await page.getByRole("button", { name: "Expand actions" }).click()
  await expect(page.getByRole("button", { name: "Action", exact: true })).toBeVisible()
})

test("composed controls retain forced-colors focus", async ({ page }) => {
  await page.goto("/iframe.html?id=controls-minimizablebarregion--default&viewMode=story")
  await expectForcedColorsFocusRing(page, page.getByRole("button", { name: "Expand actions", exact: true }))
})

for (const state of ["focused", "disabled"] as const) {
  test(`composed controls ${state} @visual`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.emulateMedia({ reducedMotion: "reduce", colorScheme: "light" })
    const variant = state === "disabled" ? "disabled-controls" : "default"
    await page.goto(`/iframe.html?id=controls-minimizablebarregion--${variant}&viewMode=story`)
    const control = page.getByRole("button", { name: "Expand actions", exact: true })
    if (state === "focused") {
      await page.keyboard.press("Tab")
      await control.focus()
      await expect(control).toBeFocused()
    } else {
      await expect(control).toBeDisabled()
    }
    await expect(page).toHaveScreenshot(`minimizable-bar-region-${state}.png`, {
      maxDiffPixelRatio: 0.002,
      maxDiffPixels: 50,
    })
  })
}

for (const reducedMotion of ["reduce", "no-preference"] as const) {
  for (const story of ["controlled-focus", "layout-focus", "textarea-focus", "select-focus"]) {
    test(`controlled focus handoff and selected-marker fallback: ${story}, ${reducedMotion} @browser-matrix`, async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion })
      await page.goto(`/iframe.html?id=controls-minimizablebarregion--${story}&viewMode=story`)
      const field = page.getByLabel("Retained draft")
      await expect(field).toBeVisible()
      if (story !== "select-focus") await field.fill("Retained user draft")
      await field.focus()
      await page.keyboard.press("F8")
      const restore = page.getByRole("button", { name: "Restore actions", exact: true })
      await expect(restore).toBeFocused()
      await expect(field).toHaveAttribute("aria-label", "Retained draft")
      await expect(field.locator("xpath=ancestor::*[@inert]").first()).toHaveCount(1)
      await page.keyboard.press("Enter")
      await expect(field).toBeFocused()
      if (story !== "select-focus") await expect(field).toHaveValue("Retained user draft")
    })
  }
  test(`minimization preserves outside focus: ${reducedMotion} @browser-matrix`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion })
    await page.goto("/iframe.html?id=controls-minimizablebarregion--controlled-focus&viewMode=story")
    const outside = page.getByRole("button", { name: "Outside minimize", exact: true })
    await outside.focus()
    await page.keyboard.press("Enter")
    await expect(outside).toBeFocused()
    await expect(page.locator("[data-minimized]")).toHaveAttribute("data-minimized", "true")
  })
}

test("grow toggle releases a prior intrinsic reservation in a bounded host (L-013) @browser-matrix", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/iframe.html?id=controls-minimizablebarregion--growth-probe&viewMode=story")
  const region = page.locator(".lq-adaptive-morph")
  await region.evaluate((node) => {
    const host = node.parentElement
    if (!host) throw new Error("Missing fixture host")
    host.style.display = "block"
    host.style.width = "120px"
  })
  await expect.poll(() => region.evaluate((node) => node.style.minWidth)).not.toBe("")
  await page.getByRole("button", { name: "Toggle growth" }).click()
  await expect(region).toHaveAttribute("data-grow", "true")
  await expect.poll(() => region.evaluate((node) => node.style.minWidth)).toBe("")
  expect(await region.evaluate((node) => node.getBoundingClientRect().width)).toBeCloseTo(120, 0)
})
