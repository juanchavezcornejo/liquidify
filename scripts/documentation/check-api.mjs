import { createHash } from "node:crypto"
import { readFile } from "node:fs/promises"
import { resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { propDisplayTypes } from "./api-types.mjs"
import { compactProp } from "./contract.mjs"
import { resolveLinkedComponents } from "./linked-components.mjs"

const equal = (a, b) => JSON.stringify(a) === JSON.stringify(b)
const hash = (value) => createHash("sha256").update(value).digest("hex")
const json = async (path) => JSON.parse(await readFile(path, "utf8"))
export function checkApiBundle(bundle, component, evidence) {
  const diagnostics = []
  const add = (property, code, actual, expected) =>
    diagnostics.push({ component: bundle.slug, property, code, actual: actual ?? null, expected })
  if ("branches" in bundle.contract) add("*", "branch-details", bundle.contract.branches, "absent")
  const selected = bundle.page.props.map((p) => p.name)
  if (
    !equal(
      selected,
      bundle.contract.props.map((p) => p.name),
    )
  )
    add(
      "*",
      "selected-properties",
      bundle.contract.props.map((p) => p.name),
      selected,
    )
  for (const selection of bundle.page.props) {
    if (Object.keys(selection).some((key) => !["name", "note"].includes(key)))
      add(selection.name, "protected-override", selection, "name and optional note only")
  }
  for (const prop of bundle.contract.props) {
    const raw = component.props.find((p) => p.name === prop.name)
    if (!raw) {
      add(prop.name, "unknown-property", prop.name, "an exported callable property")
      continue
    }
    if ("branches" in prop) add(prop.name, "branch-details", prop.branches, "absent")
    if (prop.type !== raw.type || prop.required !== raw.required)
      add(
        prop.name,
        "contract-mismatch",
        { type: prop.type, required: prop.required },
        { type: raw.type, required: raw.required },
      )
    if (!equal(prop.typeReference, raw.typeReference))
      add(prop.name, "named-type-reference", prop.typeReference, raw.typeReference)
    const expectedDefault = compactProp(raw).defaultValue
    if (prop.defaultValue !== expectedDefault) add(prop.name, "default-value", prop.defaultValue, expectedDefault)
    try {
      const expected = propDisplayTypes(raw, evidence)
      if (!equal(prop.displayTypes, expected)) add(prop.name, "display-types", prop.displayTypes, expected)
    } catch (error) {
      add(prop.name, "invalid-type", raw.type, error.message)
    }
  }
  return diagnostics.sort((a, b) =>
    `${a.component}\0${a.property}\0${a.code}`.localeCompare(`${b.component}\0${b.property}\0${b.code}`, "en"),
  )
}
export function checkLinkedApiBundle(bundle, component, evidence) {
  try {
    const expected = resolveLinkedComponents(bundle.page, component, evidence)
    return equal(bundle.linkedComponents ?? [], expected)
      ? []
      : [
          {
            component: component.slug,
            property: "linkedComponents",
            code: "linked-contract-mismatch",
            actual: "stale or altered member contracts",
            expected: "matching exported member callables, notes and display types",
          },
        ]
  } catch (error) {
    return [
      {
        component: component.slug,
        property: "linkedComponents",
        code: "invalid-linked-selection",
        actual: error.message,
        expected: "valid exported member selections",
      },
    ]
  }
}
export async function checkApiExports({ packageRoot, slugs } = {}) {
  const diagnostics = [],
    pages = [],
    pending = []
  try {
    const metadata = await json(resolve(packageRoot, "dist/metadata.json"))
    const { fingerprint, ...payload } = metadata
    if (hash(JSON.stringify(payload)) !== fingerprint) throw new Error("Package metadata fingerprint mismatch")
    // All compiler inputs and generated artifacts must match the shipped metadata.
    for (const [path, expected] of Object.entries(metadata.artifacts)) {
      if (path.startsWith("/") || path.includes("\\") || path.split("/").includes(".."))
        throw new Error("Unsafe artifact path")
      if (hash(await readFile(resolve(packageRoot, path))) !== expected)
        throw new Error(`Stale package artifact: ${path}`)
    }
    const evidence = await json(resolve(packageRoot, "dist/documentation/api-type-evidence.json"))
    if (![1, 2].includes(evidence.schemaVersion)) throw new Error("Unsupported API type evidence")
    const index = await json(resolve(packageRoot, "dist/documentation/templates/index.json"))
    const requested = slugs?.length
      ? slugs.map((name) => {
          const component = metadata.components.find(
            (c) => c.slug.toLowerCase() === name.toLowerCase() || c.name.toLowerCase() === name.toLowerCase(),
          )
          if (!component) throw new Error(`Unknown component: ${name}`)
          return component.slug
        })
      : metadata.components.map((c) => c.slug)
    for (const slug of [...new Set(requested)].sort()) {
      const record = index.components.find((c) => c.slug === slug)
      if (!record) throw new Error(`Missing template inventory entry: ${slug}`)
      if (record.status === "not authored") {
        pending.push({ component: slug, status: "not authored" })
        continue
      }
      const bundle = await json(resolve(packageRoot, `dist/documentation/templates/${slug}.json`))
      if (![4, 5].includes(bundle.schemaVersion))
        throw new Error(`${slug}: API display validation requires template bundle v4 or v5`)
      const { fingerprint, ...body } = bundle
      if (hash(JSON.stringify(body)) !== fingerprint || fingerprint !== record.fingerprint)
        throw new Error(`${slug}: bundle fingerprint mismatch`)
      const component = metadata.components.find((c) => c.slug === slug)
      if (!Object.hasOwn(evidence.components, slug)) throw new Error(`${slug}: missing callable evidence`)
      diagnostics.push(...checkApiBundle(bundle, component, evidence.components[slug]))
      diagnostics.push(...checkLinkedApiBundle(bundle, component, evidence.components))
      pages.push(slug)
    }
  } catch (error) {
    diagnostics.push({
      component: "package",
      property: "*",
      code: "invalid-package",
      actual: error.message,
      expected: "matching built package artifacts",
    })
  }
  diagnostics.sort((a, b) =>
    `${a.component}\0${a.property}\0${a.code}`.localeCompare(`${b.component}\0${b.property}\0${b.code}`, "en"),
  )
  return { valid: diagnostics.length === 0, pages, pending, diagnostics }
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2),
    at = args.indexOf("--package")
  const packageRoot = at < 0 ? resolve("packages/@liquidify/react") : resolve(args[at + 1])
  const slugs = args.filter((arg, i) => !arg.startsWith("--") && i !== at + 1)
  // Without --package the first positional argument is still a component.
  const result = await checkApiExports({ packageRoot, slugs: at < 0 ? args.filter((a) => !a.startsWith("--")) : slugs })
  console.log(
    args.includes("--json")
      ? JSON.stringify(result, null, 2)
      : [
          `${result.valid ? "Valid" : "Invalid"} API references: ${result.pages.length} templates; ${result.pending.length} not authored`,
          ...result.diagnostics.map(
            (d) =>
              `${d.component}.${d.property} [${d.code}]: actual ${JSON.stringify(d.actual)}; expected ${JSON.stringify(d.expected)}`,
          ),
        ].join("\n"),
  )
  if (!result.valid) process.exitCode = 1
}
