import { expect, test } from "@playwright/test"

// Mutation-Probe: remove the direct-child combinators; an expanded parent rotates its collapsed child.
const tags = ["@browser-matrix"]
const story = "/iframe.html?id=controls-disclosuregroup--directionality&viewMode=story"
const angles = { right: [1, 0, 0, 1], down: [0, 1, -1, 0], left: [-1, 0, 0, -1] } as const

for (const theme of ["light", "dark"] as const) {
  test(`independent default/custom RTL indicators (${theme})`, { tag: tags }, async ({ page }, testInfo) => {
    await page.emulateMedia({ colorScheme: theme, reducedMotion: "reduce" })
    await page.goto(`${story}&globals=labTheme:${theme}`)
    const header = (name: string) => page.getByRole("button", { name, exact: true })
    const direction = async (name: string, expected: keyof typeof angles) => {
      const matrix = await header(name)
        .locator(":scope > .lq-disclosure-group-chevron")
        .evaluate((node) => {
          const value = new DOMMatrixReadOnly(getComputedStyle(node).transform)
          return [value.a, value.b, value.c, value.d]
        })
      angles[expected].forEach((value, index) => {
        expect(matrix[index]).toBeCloseTo(value, 5)
      })
    }
    await direction("Outer LTR", "down")
    await direction("Nested LTR", "right")
    await direction("Outer RTL", "down")
    await direction("Nested RTL", "left")
    await direction("Nested expanded RTL", "down")
    await direction("Local LTR", "right")
    await direction("Null default RTL", "left")
    await direction("Custom RTL", "right")
    await direction("Empty custom RTL", "right")
    for (const name of ["Nested RTL", "Null default RTL", "Custom RTL", "Empty custom RTL", "Local LTR"]) {
      await header(name).click()
      await expect(header(name)).toHaveAttribute("aria-expanded", "true")
      await direction(name, "down")
      await expect(header("Outer RTL")).toHaveAttribute("aria-expanded", "true")
    }
    await header("Outer RTL").click()
    await expect(header("Nested RTL")).toHaveCount(0)
    await header("Outer RTL").press("Enter")
    await direction("Nested RTL", "left")
    await direction("Local LTR", "right")
    await direction("Custom RTL", "right")
    await testInfo.attach(`disclosure-direction-${theme}`, {
      body: await page.screenshot({ fullPage: true }),
      contentType: "image/png",
    })
  })
}

test("a parent roll does not animate a newly mounted nested default-expanded group", { tag: tags }, async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" })
  await page.goto(story)
  const outer = page.getByRole("button", { name: "Outer RTL", exact: true })
  await outer.click()
  await expect(page.getByRole("button", { name: "Nested expanded RTL", exact: true })).toHaveCount(0)
  await outer.evaluate((node) => (node as HTMLButtonElement).click())
  const nested = page.getByRole("button", { name: "Nested expanded RTL", exact: true })
  await nested.waitFor({ state: "attached" })
  const animation = await nested.evaluate((node) => {
    const content = node.parentElement?.querySelector(":scope > .lq-disclosure-group-content")
    if (!content) throw new Error("Nested expanded content is missing")
    return getComputedStyle(content).animationName
  })
  expect(animation).toBe("none")
})
