import { expect, test } from "@playwright/test"

// Mutation-Probe: remove either opaque-fill rule in glass.css. The app/OS
// computed opaque-fill assertions fail on the clear material.
for (const scheme of ["light", "dark"] as const) {
  for (const os of [false, true]) {
    test(`glass readability fallback ${scheme} OS=${os}`, { tag: ["@browser-matrix"] }, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme, contrast: os ? "more" : "no-preference" })
      await page.goto(`/iframe.html?id=controls-slider--default&viewMode=story&globals=labTheme:${scheme}`)
      await expect(page.getByRole("slider").first()).toBeVisible()
      // Isolate the shipped CSS contract from the representative component.
      await page.evaluate((scheme) => {
        const host = document.createElement("div")
        host.id = "contrast-probe"
        host.style.cssText = `color-scheme:${scheme};background:linear-gradient(90deg,black,white)`
        for (const material of ["clear", "regular", "frosted"]) {
          const surface = document.createElement("div")
          surface.className = "lq-glass"
          surface.dataset.glassMaterial = material
          surface.style.cssText = "padding:24px;margin:24px"
          surface.innerHTML = 'Readable surface <button class="lq-button" data-variant="glass">Focus action</button>'
          host.append(surface)
        }
        document.body.append(host)
      }, scheme)
      const read = () =>
        page.locator("#contrast-probe .lq-glass").evaluateAll((els) =>
          els.map((el) => {
            const s = getComputedStyle(el)
            const rgba = (color: string) => {
              const canvas = document.createElement("canvas")
              const ctx = canvas.getContext("2d")
              if (!ctx) throw new Error("Missing canvas context")
              ctx.fillStyle = color
              ctx.fillRect(0, 0, 1, 1)
              return Array.from(ctx.getImageData(0, 0, 1, 1).data)
            }
            return {
              fill: rgba(s.backgroundColor),
              filter: s.backdropFilter,
              material: el.getAttribute("data-glass-material"),
            }
          }),
        )
      const before = await read()
      for (const active of [true, false, true]) {
        await page.locator("#contrast-probe .lq-glass").evaluateAll(
          (els, active) =>
            els.forEach((el) => {
              if (active) el.setAttribute("data-glass-contrast", "on")
              else el.removeAttribute("data-glass-contrast")
            }),
          active,
        )
        const after = await read()
        await page.locator("#contrast-probe button").first().focus()
        if (active || os) {
          const ratio = await page
            .locator("#contrast-probe button")
            .first()
            .evaluate((el) => {
              const canvas = document.createElement("canvas")
              const ctx = canvas.getContext("2d")
              if (!ctx) throw new Error("Missing canvas context")
              ctx.fillStyle = getComputedStyle(el).outlineColor
              ctx.fillRect(0, 0, 1, 1)
              const rgba = Array.from(ctx.getImageData(0, 0, 1, 1).data)
              const luminance = rgba.slice(0, 3).reduce((sum, value, i) => {
                const channel = value / 255
                return (
                  sum +
                  (channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4) *
                    ([0.2126, 0.7152, 0.0722][i] ?? 0)
                )
              }, 0)
              return getComputedStyle(el).colorScheme === "dark" ? (luminance + 0.05) / 0.05 : 1.05 / (luminance + 0.05)
            })
          expect(ratio).toBeGreaterThanOrEqual(3)
        }
        after.forEach((value, i) => {
          const initial = before[i]
          if (!initial) throw new Error("Missing initial surface measurement")
          expect(value.material).toBe(initial.material)
          expect(value.filter).toBe(initial.filter)
          if (active || os) expect(value.fill).toEqual(scheme === "light" ? [255, 255, 255, 255] : [0, 0, 0, 255])
          else expect(value.fill).toEqual(initial.fill)
        })
      }
    })
  }
}

for (const os of [false, true]) {
  test(`nested glass off/auto restores ambient palette OS=${os}`, { tag: ["@browser-matrix"] }, async ({ page }) => {
    await page.emulateMedia({ contrast: os ? "more" : "no-preference" })
    await page.goto("/iframe.html?id=internal-glass-contrast--scopes&viewMode=story&globals=labContrast:auto")
    const ambient = page.getByTestId("ambient")
    await expect(ambient).toBeVisible()
    const color = (name: string) =>
      page
        .getByTestId(name)
        .evaluate((el) => getComputedStyle(el).getPropertyValue("--lq-color-label-secondary-light").trim())
    const normal = await color("ambient")
    const buttons = ["Glass action", "Bordered action"].map((name) => page.getByRole("button", { name }))
    const opaque = await page.getByTestId("outer").evaluate((el) => getComputedStyle(el).backgroundColor)
    for (const button of buttons) {
      await expect(button).toHaveAttribute("data-glass-material", "clear")
      await expect(button).toHaveCSS("background-color", opaque)
    }
    await expect.poll(() => color("custom-off")).toBe("rgb(10, 20, 30)")
    await expect.poll(() => color("inner-off")).toBe(normal)
    await expect.poll(() => color("inner-auto")).toBe(normal)
    if (!os) expect(await color("outer")).not.toBe(normal)
    await page.getByRole("button", { name: "Toggle contrast" }).click()
    await expect.poll(() => color("outer")).toBe(normal)
    for (const button of buttons) {
      if (os) await expect(button).toHaveCSS("background-color", opaque)
      else await expect(button).not.toHaveCSS("background-color", opaque)
    }
    await page.getByRole("button", { name: "Toggle contrast" }).click()
    await expect.poll(() => color("inner-off")).toBe(normal)
  })
}
