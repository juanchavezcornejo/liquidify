import assert from "node:assert/strict"
import { readFile } from "node:fs/promises"
import { createRequire } from "node:module"
import { test } from "node:test"
import ts from "typescript-classic"
import { readDocumentationBundle } from "../metadata/button-documentation.mjs"
import { callableReferences, displayTypes, propDisplayTypes } from "./api-types.mjs"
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
test("orders documented heading and validation options without changing their members", () => {
  const prop = (name, type) => propDisplayTypes({ name, type, required: false })
  assert.deepEqual(prop("headingAs", '"h3" | "h1" | "h2" | undefined'), ['"h1"', '"h2"', '"h3"'])
  assert.deepEqual(prop("aria-invalid", 'undefined | "true" | "spelling" | boolean | "grammar" | "false"'), [
    "boolean",
    '"false"',
    '"true"',
    '"grammar"',
    '"spelling"',
  ])
  assert.deepEqual(prop("aria-invalid", '"new" | "true" | "false"'), ['"false"', '"true"', '"new"'])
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
  assert.equal(b.schemaVersion, 5)
  assert.equal(b.page.schemaVersion, 4)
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

test("documented omission defaults retain one entry per case and omit absent values", async () => {
  const prop = async (slug, name) => {
    const bundle = JSON.parse(
      await readFile(`packages/@liquidify/react/dist/documentation/templates/${slug}.json`, "utf8"),
    )
    return bundle.contract.props.find((row) => row.name === name)
  }
  assert.equal((await prop("heading", "children")).defaultValue, undefined)
  assert.equal((await prop("navigation-split-view", "compactNavigation")).defaultValue, undefined)
  assert.equal(
    (await prop("toggle", "tint")).defaultValue,
    '- variant="switch" → "green"\n- variant="button" → "green"\n- variant="checkbox" → "accent"',
  )
  assert.equal((await prop("code-block", "showCopyButton")).defaultValue, "true")
  assert.match((await prop("toggle", "defaultChecked")).defaultValue, /^`?false`?$/)
  assert.match((await prop("toggle", "checked")).description, /controlled mode.*defaultChecked/i)
  assert.equal((await prop("tooltip", "delay")).defaultValue, "500")
  assert.equal(
    (await prop("segmented-control", "defaultValue")).defaultValue,
    '- With segments → first segment’s value\n- With no segments → ""',
  )
  assert.match((await prop("segmented-control", "onChange")).description, /before the pointer is released/)
  assert.equal((await prop("tabs", "contentPlacement")).defaultValue, '- Tab mode → "top"\n- Navigation mode → unused')
  assert.match((await prop("tabs", "children")).description, /direct children/)
  assert.match((await prop("tabs", "onChange")).description, /Modified clicks keep native link behavior/)
  const themeType = await prop("theme", "type")
  assert.match(themeType.description, /follow the user's appearance preference/)
  assert.doesNotMatch(themeType.description, /ADR-\d+|—/)
  assert.match((await prop("tooltip", "trigger")).description, /forward the supplied props and ref/)
  assert.match((await prop("tooltip", "placement")).description, /preferred side/)
  assert.match((await prop("tooltip", "onOpenChange")).description, /update open to accept the requested value/)
  assert.equal(
    (await prop("share-link", "size")).defaultValue,
    '- In a ControlGroup → group size\n- Standalone → "regular"',
  )
  assert.equal(
    (await prop("share-link", "disabled")).defaultValue,
    "- In a disabled ControlGroup → true\n- Otherwise → false",
  )
  assert.equal(
    (await prop("share-link", "tint")).defaultValue,
    "- In a tinted ControlGroup → group tint\n- Otherwise → no tint override",
  )
  const shareLabel = await prop("share-link", "aria-label")
  assert.equal(shareLabel.required, true)
  assert.match(shareLabel.description, /required nonblank accessible name, including when the button has visible text/)
  const sidebar = JSON.parse(
    await readFile("packages/@liquidify/react/dist/documentation/templates/sidebar.json", "utf8"),
  )
  const sidebarItem = sidebar.linkedComponents.find((component) => component.usageName === "Sidebar.Item")
  assert.equal(
    sidebarItem.props.find((row) => row.name === "rel").defaultValue,
    '- Link targeting "_blank" (ASCII case-insensitive) → "noopener noreferrer"\n- Other link targets → omitted\n- Selection button → unavailable',
  )
  const stepper = await prop("stepper", "defaultValue")
  assert.match(stepper.defaultValue, /negative finite max → max/)
  assert.match(stepper.defaultValue, /Callback mode → unavailable/)
  assert.match(stepper.description, /reversed finite bounds swap/i)
  assert.match((await prop("toggle", "variant")).description, /mixed state/)
  assert.doesNotMatch((await prop("gauge", "tint")).description, /LIQUID_COLORS|ADR-/)
  const tint = await prop("control-group", "tint")
  assert.doesNotMatch(tint.description, /LIQUID_COLORS/)
  assert(tint.displayTypes.includes('"accent"'))
})

test("named field references preserve callable and native detail on compact property rows", async () => {
  const rows = async (slug) =>
    JSON.parse(await readFile(`packages/@liquidify/react/dist/documentation/templates/${slug}.json`, "utf8")).contract
      .props
  for (const [slug, name, count] of [
    ["code-block", "CodeBlockLabels", 4],
    ["date-picker", "DatePickerLabels", 5],
    ["table", "TableLabels", 17],
  ]) {
    const prop = (await rows(slug)).find((p) => p.name === "labels")
    assert.deepEqual(prop.displayTypes, [name])
    assert.equal(prop.typeReference.fields.length, count)
    assert(prop.typeReference.fields.every((field) => field.description && field.type))
  }
  const split = await rows("navigation-split-view")
  const prop = (name) => split.find((p) => p.name === name)
  assert.deepEqual(prop("topBar").displayTypes, ["NavigationSplitViewBarOptions", "null"])
  assert.deepEqual(prop("bottomBar").typeReference, prop("topBar").typeReference)
  assert.match(prop("sidebarToggle").typeReference.definition, /controller: NavigationSplitViewController/)
  assert.match(prop("topBar").typeReference.fields.find((f) => f.name === "onStateChange").type, /AdaptiveStateChange/)
  for (const [name, element] of [
    ["sidebarProps", "aside"],
    ["sidebarContentProps", "div"],
    ["contentProps", "main"],
  ])
    assert.equal(prop(name).typeReference.definition, `ComponentPropsWithRef<"${element}">`)
  assert.deepEqual(
    prop("compactNavigation").typeReference.fields.map((f) => f.name),
    ["label", "icon", "expandLabel"],
  )
})

test("Icon defaults describe naming-prop presence without assigning an accessible name", async () => {
  const bundle = JSON.parse(await readFile("packages/@liquidify/react/dist/documentation/templates/icon.json", "utf8"))
  const defaults = Object.fromEntries(bundle.contract.props.map((prop) => [prop.name, prop.defaultValue]))
  assert.equal(
    defaults.role,
    '- With aria-label or aria-labelledby supplied → "img"\n- With neither naming prop supplied → unset',
  )
  assert.equal(
    defaults["aria-hidden"],
    "- With aria-label or aria-labelledby supplied → unset\n- With neither naming prop supplied → true",
  )
  assert.equal(defaults["aria-label"], undefined)
  assert.equal(defaults["aria-labelledby"], undefined)
})

test("Link's navigation and action rows document their distinct defaults", async () => {
  const directory = "packages/@liquidify/react/dist"
  const link = JSON.parse(await readFile(`${directory}/documentation/templates/link.json`, "utf8"))
  const metadata = JSON.parse(await readFile(`${directory}/metadata.json`, "utf8"))
  const raw = metadata.components.find((component) => component.slug === "link")
  for (const [name, expected] of [
    ["type", ["With href → unset", 'Without href → "button"']],
    [
      "size",
      [
        "Inline surface → surrounding text size",
        "Button surface in a ControlGroup → group size",
        'Other Button surfaces → "regular"',
      ],
    ],
  ]) {
    const prop = link.contract.props.find((row) => row.name === name)
    const cases = expected.map((value) => `- ${value}`).join("\n")
    assert.equal(prop.defaultValue, cases)
    const source = raw.props.find((row) => row.name === name)
    for (const branch of source.branches ?? [source]) assert.equal(branch.defaultValue, cases)
  }
  assert.match(link.contract.props.find((row) => row.name === "as").description, /constrains the declared element/i)
  assert.match(link.contract.props.find((row) => row.name === "href").description, /destination on the native anchor/i)
})
