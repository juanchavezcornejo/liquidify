import assert from "node:assert/strict"
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { test } from "node:test"
import { evidenceDiagnostic, readJson } from "./build.mjs"

test("missing receipts keep their filename and failure across checkout paths", async (t) => {
  const temp = await mkdtemp(join(tmpdir(), "liquidify-evidence-"))
  t.after(() => rm(temp, { recursive: true, force: true }))
  const receipt = join(".cache", "documentation-templates", "button", "basic", "receipt.json")
  const messages = []
  for (const name of ["checkout-a", "checkout-b"]) {
    const root = join(temp, name)
    await mkdir(root)
    await assert.rejects(readJson(join(root, receipt)), (error) => {
      const message = evidenceDiagnostic(root, error)
      assert.equal(error.code, "ENOENT")
      assert.ok(message.includes(error.code) && message.includes(receipt))
      assert.ok(!message.includes(temp))
      messages.push(message)
      return true
    })
  }
  assert.equal(messages[0], messages[1])
})

test("invalid receipt details and paths outside the checkout remain diagnostic", async (t) => {
  const root = await mkdtemp(join(tmpdir(), "liquidify-invalid-evidence-"))
  t.after(() => rm(root, { recursive: true, force: true }))
  const path = join(root, "receipt.json")
  await writeFile(path, "{invalid")
  await assert.rejects(readJson(path), (error) => {
    assert.ok(error instanceof SyntaxError)
    assert.equal(evidenceDiagnostic(root, error), error.message)
    return true
  })
  const error = new Error(`Invalid evidence ${join(`${root}-sibling`, "receipt.json")}`)
  assert.equal(evidenceDiagnostic(root, error), error.message)
})
