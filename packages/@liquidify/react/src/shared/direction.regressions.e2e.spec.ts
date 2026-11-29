import { expect, test } from "@playwright/test"

for (const mode of ["css", "auto"] as const) {
  test(`Slider pointer mapping follows browser-resolved ${mode} direction`, { tag: "@browser-matrix" }, async ({
    page,
  }) => {
    await page.goto("/iframe.html?id=controls-slider--default&viewMode=story")
    const slider = page.getByRole("slider", { name: "Rest", exact: true })
    await slider.evaluate((element, directionMode) => {
      const wrapper = element.parentElement
      if (!wrapper) throw new Error("Missing slider wrapper")
      if (directionMode === "css") wrapper.style.direction = "rtl"
      else {
        wrapper.dir = "auto"
        wrapper.prepend(document.createTextNode("مرحبا "))
      }
    }, mode)
    await expect(slider).toHaveCSS("direction", "rtl")
    const track = await slider.locator(".lq-slider-track").boundingBox()
    if (!track) throw new Error("Missing slider track")
    await page.mouse.click(track.x + track.width * 0.2, track.y + track.height / 2)
    await expect.poll(async () => Number(await slider.getAttribute("aria-valuenow"))).toBeGreaterThan(0.65)
  })
}
