import assert from "node:assert/strict"
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { dirname, resolve } from "node:path"
import { test } from "node:test"
import { fileURLToPath } from "node:url"
import {
  assertSchema,
  contentFingerprint,
  json,
  publicTokens,
  readJson,
  resolvePage,
  schemas,
  validateReferences,
} from "./build.mjs"
import { checkExampleSource } from "./examples.mjs"

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..")
const payload = await readJson(resolve(root, "packages/@liquidify/react/dist/metadata.json"))
const validation = await schemas(root),
  component = payload.components.find((c) => c.slug === "text-field")
const tokens = publicTokens(
  await readFile(resolve(root, "packages/@liquidify/tokens/build/web/ios/variables.css"), "utf8"),
)
const page = await readJson(resolve(root, "docs/components/text-field/documentation/page.json"))
const prop = (slug, name) => payload.components.find((c) => c.slug === slug).props.find((p) => p.name === name)
test("Button uses native, anchor and asChild call contracts, including event/ref requirements", () => {
  assert.match(prop("button", "asChild").type, /true/)
  assert.equal(prop("button", "href").required, false)
  assert.equal(prop("button", "href").branches[0].required, true)
  assert.match(prop("button", "href").branches[0].name, /as: "a"/)
  for (const type of ["HTMLButtonElement", "HTMLAnchorElement", "HTMLElement"]) {
    assert.match(prop("button", "ref").type, new RegExp(type))
    assert.match(prop("button", "onClick").type, new RegExp(type))
  }
  assert.equal(prop("button", "aria-label").required, true)
  assert.equal(prop("button", "children").required, false)
  assert.match(prop("button", "variant").type, /borderedProminent/)
  assert.doesNotMatch(prop("button", "variant").type, /"prominent"/)
})
test("TextField preserves conditional props, native events, refs and defaults", () => {
  assert.match(prop("text-field", "secure").branches[0].name, /multiline: false/)
  assert.match(prop("text-field", "sizing").branches[0].name, /multiline: true/)
  assert.equal(prop("text-field", "sizing").defaultValue, undefined)
  assert.equal(prop("text-field", "sizing").branches[0].defaultValue, '`"relative"`')
  assert.match(prop("text-field", "ref").type, /HTMLTextAreaElement/)
  assert.match(prop("text-field", "ref").type, /HTMLInputElement/)
  assert.equal(prop("text-field", "aria-label").required, false)
})
test("protected technical fields and structural corruption fail even in draft", () => {
  for (const override of [{ type: "any" }, { required: true }, { defaultValue: "false" }, { branches: [] }]) {
    const value = structuredClone(page)
    value.status = "draft"
    value.props[0] = { ...value.props[0], ...override }
    assert.throws(() => assertSchema(validation.page, value, "fixture"), /protected facts/)
  }
  const token = structuredClone(page)
  token.tokens = [{ name: "--lq-space-8", value: "2px" }]
  assert.throws(() => assertSchema(validation.page, token, "fixture"), /protected facts/)
  const unknown = structuredClone(page)
  unknown.props.push({ name: "invented" })
  assert.throws(() => validateReferences(unknown, component), /Unknown prop/)
  const repeated = structuredClone(page)
  repeated.examples.push(repeated.examples[0])
  assert.throws(() => validateReferences(repeated, component), /Duplicate example/)
  const missing = structuredClone(page)
  missing.sections[0].blocks.push({ kind: "example", id: "missing" })
  assert.throws(() => validateReferences(missing, component), /Unknown example/)
})
test("public tokens preserve units and theme selectors; internal names are absent", () => {
  const tokens = publicTokens(
    ':root { --lq-space-8: 0.5rem; --lq-color-test: #fff; } [data-theme="dark"] { --lq-color-test: #000; }',
  )
  assert.deepEqual(tokens.get("--lq-space-8"), { ":root": "0.5rem" })
  assert.deepEqual(tokens.get("--lq-color-test"), { ":root": "#fff", '[data-theme="dark"]': "#000" })
  assert.equal(tokens.has("--lq-button-fill"), false)
  assert.equal(tokens.has("--lq-space-"), false)
})
test("actual example type checking rejects unsupported enums and invalid conditional combinations", () => {
  assert.throws(
    () =>
      checkExampleSource(
        root,
        'import {Button} from "@liquidify/react"; export default () => <Button aria-label="Action" variant="prominent"/>',
      ),
    /not assignable/,
  )
  assert.throws(
    () =>
      checkExampleSource(
        root,
        'import {TextField} from "@liquidify/react"; export default () => <TextField multiline secure/>',
      ),
    /not assignable/,
  )
  assert.throws(
    () =>
      checkExampleSource(
        root,
        'import {Button} from "@liquidify/react"; export default () => <Button aria-label="Details" as="a"/>',
      ),
    /href/,
  )
  assert.throws(
    () =>
      checkExampleSource(
        root,
        'import {Button} from "@liquidify/react"; export default () => <Button>Unnamed</Button>',
      ),
    /aria-label/,
  )
  checkExampleSource(
    root,
    'import {Button} from "@liquidify/react"; export default () => <Button aria-label="Details" asChild><a href="#x">Details</a></Button>',
  )
})
async function fixture(run) {
  const dir = await mkdtemp(resolve(tmpdir(), "liquidify-docs-"))
  try {
    for (const path of [
      "docs/component-documentation",
      "docs/components/text-field/documentation",
      component.sourcePath,
      component.specPath,
      "packages/@liquidify/react/dist/documentation/api-type-evidence.json",
    ]) {
      const dest = resolve(dir, path)
      await mkdir(dirname(dest), { recursive: true })
      await cp(resolve(root, path), dest, { recursive: true })
    }
    // This legacy fixture deliberately carries obsolete compilation evidence.
    // It must not depend on examples cached in a developer's checkout.
    for (const example of page.examples) {
      const cache = resolve(dir, ".cache/documentation/text-field", example.id)
      await mkdir(cache, { recursive: true })
      await writeFile(
        resolve(cache, "receipt.json"),
        json({
          schemaVersion: 1,
          evidence: "0".repeat(64),
          source: "0".repeat(64),
          files: {},
        }),
      )
    }
    await run(dir, resolve(dir, "docs/components/text-field/documentation/page.json"))
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
}
test("missing figures, stale evidence and draft-to-ready transitions fail closed", async () =>
  fixture(async (dir, path) => {
    const value = await readJson(path)
    // Historical evidence must fail closed after the TextField contract changes.
    const archived = await readJson(resolve(root, "scripts/documentation/fixtures/text-field-legacy-evidence.json"))
    const run = () => resolvePage(dir, { ...payload, ...archived }, component, validation, tokens)
    await assert.rejects(run, /stale example compilation|stale capture evidence/)
    value.status = "draft"
    delete value.review
    delete value.figures[0].capture
    await writeFile(path, json(value))
    const bundle = (await run()).bundle
    assert.ok(bundle.diagnostics.some((d) => d.startsWith("Figure")))
    value.status = "ready"
    await writeFile(path, json(value))
    await assert.rejects(run, /is ready but failed/)
    await writeFile(path, json(page))
    await writeFile(resolve(dir, component.sourcePath), "// changed implementation evidence")
    await assert.rejects(run, /stale|Editorial review/)
  }))
test("unresolved internal token selections fail in drafts", async () =>
  fixture(async (dir, path) => {
    const value = structuredClone(page)
    value.status = "draft"
    value.tokens = [{ name: "--lq-button-fill" }]
    await writeFile(path, json(value))
    await assert.rejects(() => resolvePage(dir, payload, component, validation, tokens), /Unresolved public token/)
  }))
test("review binds content while status alone does not invalidate it", () => {
  assert.equal(contentFingerprint({ ...page, status: "draft" }), contentFingerprint(page))
  assert.notEqual(contentFingerprint({ ...page, summary: "A changed claim" }), contentFingerprint(page))
})
test("the declared v1 inventory includes root-only components and keeps drafts explicit", async () => {
  const index = await readJson(resolve(root, "packages/@liquidify/react/dist/documentation/index.json"))
  const inventory = await readJson(resolve(root, "docs/component-documentation/inventory.json"))
  assert.equal(index.components.length, payload.components.length)
  assert.deepEqual(index.components.map((c) => c.slug).sort(), inventory.components)
  for (const entry of index.components) {
    const bundle = await readJson(resolve(root, "packages/@liquidify/react/dist/documentation", entry.path))
    assert.equal(entry.status, bundle.page.status)
    if (entry.status === "ready") {
      assert.ok(bundle.page.review)
      assert.deepEqual(entry.diagnostics, [])
    } else assert.equal(entry.status, "draft")
  }
  assert.ok(payload.components.some((c) => c.importPath === "@liquidify/react"))
})

test("ready pages cannot omit conditional API branches from their selected references", async () =>
  fixture(async (dir, path) => {
    const value = structuredClone(page)
    value.props = [{ name: "secure" }]
    await writeFile(path, json(value))
    await assert.rejects(() => resolvePage(dir, payload, component, validation, tokens), /Missing API branch/)
  }))
