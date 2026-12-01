import assert from "node:assert/strict"
import { test } from "node:test"
import { factComponent, resolveLinkedComponents } from "./linked-components.mjs"

const prop = (name, type) => ({
  name,
  type,
  required: false,
  description: "",
  declaredIn: "packages/@liquidify/react/src/example.tsx",
})
const component = {
  slug: "example",
  name: "Example",
  props: [prop("ref", "Ref<HTMLDivElement>")],
  linkedComponents: [
    {
      member: "Item",
      usageName: "Example.Item",
      anchor: "api-example-item",
      props: [prop("ref", "Ref<HTMLButtonElement>"), prop("onClick", "(() => void) | undefined")],
    },
  ],
}
test("member facts resolve against their own callable instead of colliding with parent props", () => {
  assert.equal(factComponent(component, { member: "Item" }).props[0].type, "Ref<HTMLButtonElement>")
  assert.equal(factComponent(component, {}).props[0].type, "Ref<HTMLDivElement>")
  const [item] = resolveLinkedComponents({}, component)
  assert.deepEqual(item.props.find((prop) => prop.name === "onClick").displayTypes, ["function"])
})
test("unknown members, duplicate selections and authored technical overrides fail", () => {
  for (const selection of [
    { member: "Missing" },
    { member: "Item", props: [{ name: "missing" }] },
    { member: "Item", props: [{ name: "ref", type: "any" }] },
    { member: "Item", props: [{ name: "ref" }, { name: "ref" }] },
  ])
    assert.throws(() => resolveLinkedComponents({ linkedComponents: [selection] }, component))
  assert.throws(
    () => resolveLinkedComponents({ linkedComponents: [{ member: "Item" }, { member: "Item" }] }, component),
    /Duplicate/,
  )
  assert.throws(() => factComponent(component, { member: "Missing" }), /Unknown linked/)
})
