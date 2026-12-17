import assert from "node:assert/strict"
import { readFile } from "node:fs/promises"
import { test } from "node:test"
import { componentFamilies } from "./component-families.mjs"

const metadata = Object.fromEntries(
  await Promise.all(
    ["react", "motion"].map(async (name) => [
      name,
      JSON.parse(await readFile(`packages/@liquidify/${name}/dist/metadata.json`, "utf8")),
    ]),
  ),
)
test("every family member has a real callable contract, canonical identity and scoped anchor", () => {
  for (const family of componentFamilies) {
    const parent = metadata[family.packageName.split("/")[1]].components.find(
      (component) => component.slug === family.slug,
    )
    assert.ok(parent, family.name)
    assert.deepEqual(
      parent.linkedComponents.map((member) => member.member),
      family.members.map((member) => member.member),
    )
    for (const member of parent.linkedComponents) {
      assert.ok(member.props.length > 0, `${member.usageName} must not lose inferred declaration props`)
      assert.ok(member.anchor.startsWith(`api-${parent.slug}-`))
      assert.equal(member.usageName, `${parent.name}.${member.member}`)
    }
  }
})
test("owned children are absent from page inventory while shared Section retains the same contract", () => {
  const react = metadata.react.components
  for (const family of componentFamilies)
    for (const member of family.members)
      for (const slug of member.retiredSlugs) assert.ok(!react.some((component) => component.slug === slug), slug)
  const form = react.find((component) => component.slug === "form")
  const section = react.find((component) => component.slug === "section")
  assert.deepEqual(form.linkedComponents.find((member) => member.member === "Section").props, section.props)
  assert.match(
    form.linkedComponents.find((member) => member.member === "Header").props.find((prop) => prop.name === "ref").type,
    /HTMLDivElement/,
  )
  const item = react
    .find((component) => component.slug === "list")
    .linkedComponents.find((member) => member.member === "Item")
  for (const name of ["href", "value", "onClick", "ref"])
    assert.ok(
      item.props.some((prop) => prop.name === name),
      name,
    )
})

test("motion facade contracts retain the implementation's documented defaults", () => {
  const parent = metadata.motion.components.find((component) => component.slug === "glass-effect-container")
  const item = parent.linkedComponents.find((member) => member.member === "Item")
  for (const [contract, expected] of [
    [parent, { spacing: "16", material: '"regular"', animated: "true" }],
    [item, { present: "true", keepMounted: "false", restoreFocus: "true" }],
  ])
    for (const [name, value] of Object.entries(expected))
      assert.equal(
        contract.props.find((prop) => prop.name === name).defaultValue,
        value,
        `${contract.usageName ?? contract.name}.${name}`,
      )
})

test("shipped guides use current canonical paths and reviewed documentation status", async () => {
  const index = JSON.parse(await readFile("packages/@liquidify/react/dist/documentation/index.json", "utf8"))
  for (const component of metadata.react.components) {
    const guide = index.components.find((item) => item.slug === component.slug)
    assert.equal(guide.canonical, `/docs/components/${component.slug}`)
    assert.equal(component.documentationUrl, guide.canonical)
    assert.equal(component.documentationStatus, guide.status === "ready" ? "stable" : "draft")
  }
  assert.equal(
    metadata.motion.components.find((item) => item.slug === "glass-effect-container").documentationUrl,
    "/docs/developing-and-support/motion#api-glass-effect-container",
  )
})
