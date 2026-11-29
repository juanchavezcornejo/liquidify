// Mutation-Probe: removing TextSurface reset integration leaves the edited
// values in the first test. The shared TextEditor path must pass too.
import { expect, test } from "@playwright/test"

const FORMS = "/iframe.html?id=audit-regressions-textfield--forms&viewMode=story"
const OVERLAY = "/iframe.html?id=audit-regressions-textfield--overlay&viewMode=story"
const tags = ["@browser-matrix"]

test("native reset and form.reset silently restore all uncontrolled text surfaces", { tag: tags }, async ({ page }) => {
  await page.goto(FORMS)
  for (const trigger of ["Reset form", "Reset with API"]) {
    for (const name of ["Input", "Textarea", "Editor"])
      await page.getByRole("textbox", { name, exact: true }).fill("edited")
    const before = await page.getByLabel("Events").textContent()
    await page.getByRole("button", { name: trigger, exact: true }).click()
    for (const name of ["Input", "Textarea", "Editor"])
      await expect(page.getByRole("textbox", { name, exact: true })).toHaveValue("seed")
    await expect(page.getByLabel("Events")).toHaveText(before as string)
  }
})

test("ancestor cancellation and controlled ownership are respected", { tag: tags }, async ({ page }) => {
  await page.goto(FORMS)
  const input = page.getByRole("textbox", { name: "Input", exact: true })
  const controlled = page.getByRole("textbox", { name: "Controlled", exact: true })
  await input.fill("edited")
  await controlled.fill("owned")
  await page.getByRole("checkbox", { name: "Cancel reset", exact: true }).check()
  await page.getByRole("button", { name: "Reset form", exact: true }).click()
  await expect(input).toHaveValue("edited")
  await expect(controlled).toHaveValue("owned")
  await page.getByRole("checkbox", { name: "Cancel reset", exact: true }).uncheck()
  await page.getByRole("button", { name: "Reset form", exact: true }).click()
  await expect(input).toHaveValue("seed")
  await expect(controlled).toHaveValue("owned")
  await page.getByRole("checkbox", { name: "Parent resets controlled", exact: true }).check()
  await page.getByRole("button", { name: "Reset form", exact: true }).click()
  await expect(controlled).toHaveValue("seed")
})

for (const mode of ["Disable fields", "Read only fields"]) {
  test(`native reset still restores ${mode.toLowerCase()}`, { tag: tags }, async ({ page }) => {
    await page.goto(FORMS)
    for (const name of ["Input", "Textarea", "Editor"])
      await page.getByRole("textbox", { name, exact: true }).fill("edited")
    await page.getByRole("checkbox", { name: mode, exact: true }).check()
    await page.getByRole("button", { name: "Reset form", exact: true }).click()
    for (const name of ["Input", "Textarea", "Editor"])
      await expect(page.getByRole("textbox", { name, exact: true })).toHaveValue("seed")
  })
}

test("current native form association and replacement textarea receive reset", { tag: tags }, async ({ page }) => {
  await page.goto(FORMS)
  const field = page.getByRole("textbox", { name: "Input", exact: true })
  await field.fill("edited")
  await field.evaluate((el) => el.setAttribute("form", "other-reset-form"))
  await page.getByRole("button", { name: "Reset form", exact: true }).click()
  await expect(field).toHaveValue("edited")
  await page.getByRole("button", { name: "Reset other form", exact: true }).click()
  await expect(field).toHaveValue("seed")
  const changing = page.getByRole("textbox", { name: "Changing branch", exact: true })
  await changing.fill("edited")
  await page.getByRole("button", { name: "Change branch", exact: true }).click()
  await expect(changing).toHaveJSProperty("tagName", "TEXTAREA")
  await page.getByRole("button", { name: "Reset form", exact: true }).click()
  await expect(changing).toHaveValue("seed")
})

test("reset inside Dialog preserves form semantics and caller-owned draft on reopen", { tag: tags }, async ({
  page,
}) => {
  await page.goto(OVERLAY)
  await page.getByRole("button", { name: "Open draft", exact: true }).click()
  for (const name of ["Dialog input", "Dialog textarea", "Dialog editor", "Dialog controlled"])
    await page.getByRole("textbox", { name, exact: true }).fill("edited")
  await page.getByRole("button", { name: "Reset draft", exact: true }).click()
  for (const name of ["Dialog input", "Dialog textarea", "Dialog editor", "Dialog controlled"])
    await expect(page.getByRole("textbox", { name, exact: true })).toHaveValue("seed")
  await page.getByRole("textbox", { name: "Dialog controlled", exact: true }).fill("retained")
  await page.getByRole("button", { name: "Close draft", exact: true }).click()
  await page.getByRole("button", { name: "Open draft", exact: true }).click()
  await expect(page.getByRole("textbox", { name: "Dialog controlled", exact: true })).toHaveValue("retained")
})
