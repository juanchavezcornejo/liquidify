import assert from "node:assert/strict"
import { readFile } from "node:fs/promises"
import { createRequire } from "node:module"
import { test } from "node:test"
import ts from "typescript-classic"
import { readDocumentationBundle } from "../metadata/button-documentation.mjs"
import { callableReferences, displayTypes } from "./api-types.mjs"
import { checkApiBundle, checkApiExports } from "./check-api.mjs"

// Mutation-Probe: complete authored/pending inventory partition, including Figure's canonical template.

const optional = { optional: true }
test("normalizes complete union alternatives, optionality and boolean values", () => {
  for (const [type, expected] of [
    ['(undefined | "button") | ("a")', ['"button"', '"a"']],
    ["(() => void) | undefined", ["function"]],
    ["(false | undefined) | (true)", ["boolean"]],
    ["boolean | false | true", ["boolean"]],
    ["string | null | undefined", ["string", "null"]],
    ["(true) | undefined", ["true"]],
    ['false | "false" | "true" | undefined', ["false", '"false"', '"true"']],
    ["string | (string | null)", ["string", "null"]],
  ])
    assert.deepEqual(displayTypes(type, optional), expected, type)
  assert.deepEqual(displayTypes("string | undefined"), ["string", "undefined"])
  assert.deepEqual(displayTypes("undefined"), ["undefined"])
  assert.throws(() => displayTypes("undefined", optional), /no display values/)
})
test("preserves nested syntax, literal pipes, generics, references and nullable callbacks", () => {
  for (const [type, expected] of [
    ['"|" | "a|b"', ['"|"', '"a|b"']],
    ["Array<string | undefined> | undefined", ["Array<string | undefined>"]],
    ["[string, number | undefined] | null", ["[string, number | undefined]", "null"]],
    ["{value: string | undefined; run: () => void} | undefined", ["{value: string | undefined; run: () => void}"]],
    ["(A | B) & C", ["(A | B) & C"]],
    [
      "Ref<HTMLButtonElement> | Ref<HTMLAnchorElement> | undefined",
      ["Ref<HTMLButtonElement>", "Ref<HTMLAnchorElement>"],
    ],
    ["((x: string | undefined) => string | undefined) | null | undefined", ["function", "null"]],
    ["{(x: string): void; (x: number): void} | undefined", ["function"]],
  ])
    assert.deepEqual(displayTypes(type, optional), expected, type)
  for (const invalid of ['"button")', "(false", "string |", "string; type Injected = number", ""])
    assert.throws(() => displayTypes(invalid), /Malformed/)
})
test("resolves actual callable aliases and overloads without guessing names", () => {
  const path = "/virtual-api.ts",
    source = `
    type Handler<T> = (value: T) => void;
    interface Overload { (value: string): void; (value: number): void }
    interface HandlerNamedObject { value: string }
    type CallbackOrObject = Handler<string> | {current: string};
    namespace Events { export type Activate = () => void }
  `
  const host = ts.createCompilerHost({ noLib: true })
  host.getSourceFile = (file) =>
    file === path ? ts.createSourceFile(path, source, ts.ScriptTarget.Latest, true) : undefined
  const program = ts.createProgram([path], { noLib: true, strict: true }, host)
  const checker = program.getTypeChecker(),
    file = program.getSourceFile(path)
  const text = "Handler<string> | Overload | Events.Activate | HandlerNamedObject | CallbackOrObject | undefined"
  const callables = callableReferences(text, checker, file)
  assert.deepEqual(callables, ["Handler<string>", "Overload", "Events.Activate"])
  assert.deepEqual(displayTypes(text, { ...optional, callables }), [
    "function",
    "HandlerNamedObject",
    "CallbackOrObject",
  ])
})
test("exported Button labels use callable evidence and retain exact contracts", async () => {
  const b = JSON.parse(await readFile("packages/@liquidify/react/dist/documentation/templates/button.json", "utf8"))
  const m = JSON.parse(await readFile("packages/@liquidify/react/dist/metadata.json", "utf8"))
  const e = JSON.parse(await readFile("packages/@liquidify/react/dist/documentation/api-type-evidence.json", "utf8"))
  const component = m.components.find((c) => c.slug === "button")
  const prop = (name) => b.contract.props.find((p) => p.name === name)
  assert.equal(b.schemaVersion, 4)
  assert.equal(b.page.schemaVersion, 3)
  assert.deepEqual(prop("as").displayTypes, ['"button"', '"a"'])
  assert.deepEqual(prop("asChild").displayTypes, ["boolean"])
  for (const name of ["onClick", "onPress"]) assert.deepEqual(prop(name).displayTypes, ["function"])
  assert.match(prop("onClick").type, /MouseEvent/)
  assert.equal(prop("href").requirement, "conditional")
  assert.equal(prop("aria-label").required, component.props.find((property) => property.name === "aria-label").required)
  assert(!b.contract.props.some((p) => p.name === "branches"))
  assert.deepEqual(checkApiBundle(b, component, e.components.button), [])
  for (const display of [["(false"], ["string", "string"], ["undefined", "boolean"], [], ["wrong"]]) {
    const changed = structuredClone(b)
    changed.contract.props.find((p) => p.name === "asChild").displayTypes = display
    const errors = checkApiBundle(changed, component, e.components.button)
    assert.equal(errors[0].property, "asChild")
    assert.equal(errors[0].code, "display-types")
    assert.deepEqual(errors[0].expected, ["boolean"])
  }
  const unknown = structuredClone(b)
  unknown.contract.props[0].name = "branches"
  assert(checkApiBundle(unknown, component, e.components.button).some((d) => d.code === "unknown-property"))
})
test("v3 historical bundles remain readable and validate with their frozen schema", async () => {
  const value = JSON.parse(await readFile("scripts/documentation/fixtures/button-template-v3.json", "utf8"))
  assert.equal(readDocumentationBundle(value).schemaVersion, 3)
  const require = createRequire(import.meta.url),
    validate = require("../../packages/@liquidify/react/dist/documentation/validators.cjs")
  assert.equal(validate.bundleV3(value), true, JSON.stringify(validate.bundleV3.errors))
  assert.equal(validate.bundle(value), false)
})
test("API checks accept component names and report unauthored inventory explicitly", async () => {
  const result = await checkApiExports({ packageRoot: "packages/@liquidify/react" })
  assert(result.valid, JSON.stringify(result))
  const metadata = JSON.parse(await readFile("packages/@liquidify/react/dist/metadata.json", "utf8"))
  const inventory = [...result.pages, ...result.pending.map((page) => page.component)]
  assert.deepEqual([...inventory].sort(), metadata.components.map((component) => component.slug).sort())
  assert.equal(new Set(inventory).size, inventory.length)
  assert(result.pages.includes("figure"))
  assert.deepEqual((await checkApiExports({ packageRoot: "packages/@liquidify/react", slugs: ["BUTTON"] })).pages, [
    "button",
  ])
  assert.equal((await checkApiExports({ packageRoot: "packages/@liquidify/react", slugs: ["Missing"] })).valid, false)
})

test("readonly collection modifiers are omitted from labels without stripping meaningful type text", () => {
  for (const [type, expected] of [
    ["readonly DialogAction[]", ["DialogAction[]"]],
    ["(readonly DialogAction[]) | undefined", ["DialogAction[]"]],
    ["readonly DialogAction[] | DialogAction[]", ["DialogAction[]"]],
    ["readonly [string, number | undefined]", ["[string, number | undefined]"]],
    ["readonly (string | number)[]", ["(string | number)[]"]],
    ['"readonly" | keyof Action', ['"readonly"', "keyof Action"]],
    ["{readonly value: string}", ["{readonly value: string}"]],
    ["Array<readonly string[]>", ["Array<readonly string[]>"]],
  ])
    assert.deepEqual(displayTypes(type, optional), expected, type)
})
test("Dialog actions retain readonly compiler semantics while the gate requires the readable label", async () => {
  const b = JSON.parse(await readFile("packages/@liquidify/react/dist/documentation/templates/dialog.json", "utf8"))
  const m = JSON.parse(await readFile("packages/@liquidify/react/dist/metadata.json", "utf8"))
  const e = JSON.parse(await readFile("packages/@liquidify/react/dist/documentation/api-type-evidence.json", "utf8"))
  const component = m.components.find((c) => c.slug === "dialog")
  const actions = b.contract.props.find((p) => p.name === "actions")
  assert.equal(actions.type, "readonly DialogAction[]")
  assert.deepEqual(actions.displayTypes, ["DialogAction[]"])
  assert.deepEqual(checkApiBundle(b, component, e.components.dialog), [])
  actions.displayTypes = ["readonly DialogAction[]"]
  const errors = checkApiBundle(b, component, e.components.dialog)
  assert.equal(errors.length, 1)
  assert.equal(errors[0].property, "actions")
  assert.deepEqual(errors[0].expected, ["DialogAction[]"])
})
