import { expect, test } from "@playwright/test"

const story = "/iframe.html?id=audit-textsurfacereset--default&viewMode=story"
test.beforeEach(async ({ page }) => {
  await page.goto(story)
  await page.getByRole("textbox", { name: "Editor", exact: true }).waitFor()
})
test("native reset restores all shared text surfaces silently", { tag: "@browser-matrix" }, async ({ page }) => {
  for (const name of ["Editor", "Field", "Multiline field", "Native baseline"])
    await page.getByRole("textbox", { name, exact: true }).fill("edited")
  const callbacks = (await page.getByLabel("Editing callbacks").textContent()) ?? ""
  await page.getByRole("button", { name: "Reset all", exact: true }).click()
  for (const name of ["Editor", "Field", "Multiline field", "Native baseline"])
    await expect(page.getByRole("textbox", { name, exact: true })).toHaveValue("seed")
  await expect(page.getByLabel("Editing callbacks")).toHaveText(callbacks)
  expect(
    await page.locator("#reset-form").evaluate((form: HTMLFormElement) => Object.fromEntries(new FormData(form))),
  ).toMatchObject({ editor: "seed", field: "seed", multiline: "seed", native: "seed" })
})
test("React cancellation and controlled reset ownership survive native reset", { tag: "@browser-matrix" }, async ({
  page,
}) => {
  const editor = page.getByRole("textbox", { name: "Editor", exact: true })
  const controlled = page.getByRole("textbox", { name: "Controlled editor", exact: true })
  await editor.fill("keep")
  await controlled.fill("owner edit")
  await page.getByLabel("Cancel reset", { exact: true }).check()
  await page.getByRole("button", { name: "Reset all", exact: true }).click()
  await page.waitForTimeout(50)
  await expect(editor).toHaveValue("keep")
  await expect(controlled).toHaveValue("owner edit")
  await page.getByLabel("Cancel reset", { exact: true }).uncheck()
  await page.getByRole("button", { name: "Reset all", exact: true }).click()
  await expect(editor).toHaveValue("seed")
  await expect(controlled).toHaveValue("owner edit")
  await page.getByLabel("Parent resets controlled value").check()
  const callbacks = (await page.getByLabel("Editing callbacks").textContent()) ?? ""
  await page.getByRole("button", { name: "Reset all", exact: true }).click()
  await expect(controlled).toHaveValue("parent reset")
  await expect(page.getByLabel("Editing callbacks")).toHaveText(callbacks)
})
test("reset follows current native form owner and works inside Dialog", { tag: "@browser-matrix" }, async ({
  page,
}) => {
  const editor = page.getByRole("textbox", { name: "Editor", exact: true })
  await editor.fill("edited")
  await editor.evaluate((el) => el.setAttribute("form", "other-form"))
  await page.getByRole("button", { name: "Reset all", exact: true }).click()
  await page.waitForTimeout(50)
  await expect(editor).toHaveValue("edited")
  await page.getByRole("button", { name: "Reset other", exact: true }).click()
  await expect(editor).toHaveValue("seed")
  await page.getByRole("button", { name: "Open dialog", exact: true }).click()
  const draft = page.getByRole("textbox", { name: "Dialog editor", exact: true })
  await draft.fill("edited draft")
  await page.getByRole("button", { name: "Reset draft", exact: true }).click()
  await expect(draft).toHaveValue("seed")
})
