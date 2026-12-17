import { createHash } from "node:crypto"
import { mkdir, readFile, rm, writeFile } from "node:fs/promises"
import { dirname, relative, resolve, sep } from "node:path"
import Ajv from "ajv"
import { verifyDependency } from "../metadata/button-documentation.mjs"
import { linkedSelections, resolveLinkedComponents } from "./linked-components.mjs"
export const hash = (value) => createHash("sha256").update(value).digest("hex")
export const json = (value) => `${JSON.stringify(value, null, 2)}\n`
export const readJson = async (path) => JSON.parse(await readFile(path, "utf8"))
// Diagnostics are hashed into exported documentation. Preserve the failure and
// filename while making paths inside the checkout independent of its location.
export function evidenceDiagnostic(root, error) {
  return error.message.replaceAll(resolve(root) + sep, "")
}
export const pageDirectory = (root, slug) => resolve(root, "docs/components", slug, "documentation")
export const sectionOrder = [
  "usage",
  "appearance",
  "anatomy",
  "behavior",
  "composition",
  "accessibility",
  "api",
  "customization",
  "related",
]
export async function schemas(root) {
  const ajv = new Ajv({ allErrors: true, strict: true, allowUnionTypes: true })
  const source = await readJson(resolve(root, "docs/component-documentation/page.schema.json"))
  ajv.addSchema(source)
  return {
    page: ajv.getSchema(source.$id),
    bundle: ajv.compile(await readJson(resolve(root, "docs/component-documentation/bundle.schema.json"))),
  }
}
export function assertSchema(validate, value, label) {
  if (!validate(value))
    throw new Error(
      `${label}: structural error (protected facts cannot be authored): ${JSON.stringify(validate.errors)}`,
    )
}
export function contentFingerprint(page) {
  const { review, status, ...content } = page
  return hash(JSON.stringify(content))
}
export function figureFingerprint(figures) {
  return hash(JSON.stringify(figures))
}
export function assertUnique(items, label) {
  const seen = new Set()
  for (const id of items) {
    if (seen.has(id)) throw new Error(`Duplicate ${label}: ${id}`)
    seen.add(id)
  }
}
export function blocksIn(blocks) {
  return blocks.flatMap((block) => [block, ...(block.blocks ? blocksIn(block.blocks) : [])])
}
export function validateReferences(page, component) {
  linkedSelections(page, component)
  assertUnique(
    page.sections.flatMap((s) => [s.id, ...(s.aliases ?? [])]),
    "heading",
  )
  assertUnique(
    page.examples.map((e) => e.id),
    "example",
  )
  assertUnique(
    page.figures.map((f) => f.id),
    "figure",
  )
  assertUnique(
    page.props.map((p) => p.name),
    "prop selection",
  )
  assertUnique(
    page.tokens.map((p) => p.name),
    "token selection",
  )
  const order = page.sections.map((s) => sectionOrder.indexOf(s.kind))
  if (order.some((n, i) => i > 0 && n <= order[i - 1]))
    throw new Error(`${page.slug}: sections must follow the documented reading order`)
  const props = new Map(component.props.map((p) => [p.name, p]))
  for (const selection of page.props) if (!props.has(selection.name)) throw new Error(`Unknown prop: ${selection.name}`)
  for (const block of page.sections.flatMap((s) => blocksIn(s.blocks))) {
    if (block.kind === "example" && !page.examples.some((e) => e.id === block.id))
      throw new Error(`Unknown example: ${block.id}`)
    if (block.kind === "figure" && !page.figures.some((f) => f.id === block.id))
      throw new Error(`Unknown figure: ${block.id}`)
  }
  for (const figure of page.figures)
    if (!page.examples.some((e) => e.id === figure.example))
      throw new Error(`Unknown figure example: ${figure.example}`)
  for (const example of page.examples)
    for (const claim of example.claims ?? []) {
      if (!props.has(claim.prop)) throw new Error(`Unknown claim prop: ${claim.prop}`)
      // Claims are checked against actual TypeScript in examples.mjs. Arbitrary prose is human-reviewed.
    }
}
// Read exact CSS declarations, including theme overrides and units. A name is
// public only if it is actually declared in the exported tokens stylesheet.
export function publicTokens(css) {
  const tokens = new Map()
  for (const match of css.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const selector = match[1].trim()
    for (const declaration of match[2].matchAll(/(--lq-[a-zA-Z0-9-]+)\s*:\s*([^;{}]+);/g)) {
      const values = tokens.get(declaration[1]) ?? {}
      values[selector] = declaration[2].trim()
      tokens.set(declaration[1], values)
    }
  }
  return tokens
}
export async function evidenceFor(root, payload, component, page) {
  const artifacts = Object.fromEntries(
    Object.entries(payload.artifacts).filter(([path]) => !path.startsWith("dist/documentation/")),
  )
  const sources = {}
  for (const path of [
    component.sourcePath,
    component.specPath,
    ...(component.linkedComponents ?? []).flatMap((member) => [member.sourcePath, member.specPath]),
    ...page.examples.map((e) => `docs/components/${page.slug}/documentation/${e.source}`),
    "docs/component-documentation/page.schema.json",
    "docs/component-documentation/bundle.schema.json",
    "docs/component-documentation/preview.css",
  ].filter(Boolean)) {
    sources[path] = hash(await readFile(resolve(root, path)))
  }
  sources["generated:callable-contract"] = hash(JSON.stringify(component.props))
  const evidence = { artifacts, dependencies: payload.dependencies, sources }
  return { fingerprint: hash(JSON.stringify(evidence)), ...evidence }
}
export function pngSize(bytes) {
  if (bytes.subarray(0, 8).toString("hex") !== "89504e470d0a1a0a") throw new Error("Figure must be a PNG capture")
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) }
}
export async function resolvePage(
  root,
  payload,
  component,
  validate,
  tokens,
  { checking = false, write = false } = {},
) {
  const dir = pageDirectory(root, component.slug),
    page = await readJson(resolve(dir, "page.json"))
  assertSchema(validate.page, page, component.slug)
  if (page.slug !== component.slug || page.title !== component.name)
    throw new Error(`Component identity mismatch: ${component.slug}`)
  validateReferences(page, component)
  const evidence = await evidenceFor(root, payload, component, page)
  const diagnostics = [],
    examples = {},
    figures = {},
    assets = {},
    outputs = new Map()
  const addAsset = async (source, path) => {
    const bytes = await readFile(source)
    assets[`/component-documentation/${component.slug}/${path}`] = {
      path: `dist/documentation/${component.slug}/${path}`,
      sha256: hash(bytes),
      bytes: bytes.length,
    }
    outputs.set(resolve(root, "packages/@liquidify/react/dist/documentation", component.slug, path), bytes)
    return `/component-documentation/${component.slug}/${path}`
  }
  for (const example of page.examples) {
    const code = await readFile(resolve(dir, example.source), "utf8")
    const built = resolve(root, ".cache/documentation", page.slug, example.id)
    examples[example.id] = {
      source: example.source,
      code,
      sha256: hash(code),
      preview: `/component-documentation/${page.slug}/examples/${example.id}/index.html`,
    }
    try {
      const receipt = await readJson(resolve(built, "receipt.json"))
      if (receipt.evidence !== evidence.fingerprint || receipt.source !== hash(code))
        throw new Error("stale example compilation")
      for (const [name, fingerprint] of Object.entries(receipt.files)) {
        if (hash(await readFile(resolve(built, name))) !== fingerprint)
          throw new Error("example asset fingerprint mismatch")
        await addAsset(resolve(built, name), `examples/${example.id}/${name}`)
      }
    } catch (error) {
      diagnostics.push(`Example ${example.id}: run docs:examples ${page.slug} (${evidenceDiagnostic(root, error)})`)
    }
  }
  for (const figure of page.figures) {
    if (!figure.capture) {
      if (figure.required) diagnostics.push(`Figure ${figure.id}: produce the light and dark captures`)
      continue
    }
    try {
      const capture = await readJson(resolve(dir, figure.capture))
      if (
        capture.schemaVersion !== 1 ||
        capture.example !== figure.example ||
        capture.evidence !== evidence.fingerprint ||
        capture.source !== examples[figure.example].sha256 ||
        capture.package !== payload.package.version
      )
        throw new Error("stale capture evidence")
      if (capture.viewport.width !== figure.width || capture.viewport.height !== figure.height)
        throw new Error("capture viewport mismatch")
      const themes = {}
      for (const theme of ["light", "dark"]) {
        const asset = capture.themes[theme]
        if (!/^assets\/[a-z0-9-]+\.png$/.test(asset.path)) throw new Error("invalid asset path")
        const bytes = await readFile(resolve(dir, asset.path)),
          size = pngSize(bytes)
        if (size.width !== figure.width || size.height !== figure.height || hash(bytes) !== asset.sha256)
          throw new Error(`Invalid ${theme} dimensions or fingerprint`)
        themes[theme] = await addAsset(resolve(dir, asset.path), asset.path)
      }
      figures[figure.id] = { ...figure, themes, provenance: capture }
    } catch (error) {
      diagnostics.push(`Figure ${figure.id}: ${evidenceDiagnostic(root, error)}`)
    }
  }
  const selectedTokens = page.tokens.map(({ name }) => {
    if (!tokens.has(name))
      throw new Error(`Unresolved public token: ${name}. Internal variables and prefixes cannot be selected.`)
    return { name, values: tokens.get(name), package: "@liquidify/tokens" }
  })
  if (!page.examples.length) diagnostics.push("Add a runnable usage example")
  for (const kind of ["usage", "accessibility", "api", "related"])
    if (!page.sections.some((s) => s.kind === kind)) diagnostics.push(`Add the ${kind} section`)
  if (!page.props.length) diagnostics.push("Select the props to explain in the API reference")
  const selectedBranches = new Set(
    component.props
      .filter((prop) => page.props.some((selection) => selection.name === prop.name))
      .flatMap((prop) => prop.branches?.map((branch) => branch.name) ?? []),
  )
  for (const branch of new Set(component.props.flatMap((prop) => prop.branches?.map((branch) => branch.name) ?? [])))
    if (!selectedBranches.has(branch)) diagnostics.push(`Missing API branch in selected references: ${branch}`)
  const review = page.review
  if (
    !review ||
    review.evidence !== evidence.fingerprint ||
    review.content !== contentFingerprint(page) ||
    review.figures !== figureFingerprint(figures)
  )
    diagnostics.push("Editorial review required: review prose, examples and figures against current evidence")
  if (page.status === "ready" && diagnostics.length)
    throw new Error(`${page.slug} is ready but failed:\n${diagnostics.join("\n")}`)
  const bundle = {
    schemaVersion: 3,
    slug: page.slug,
    package: { name: payload.package.name, version: payload.package.version },
    page,
    linkedComponents: resolveLinkedComponents(
      page,
      component,
      (await readJson(resolve(root, "packages/@liquidify/react/dist/documentation/api-type-evidence.json"))).components,
    ),
    contract: {
      name: component.name,
      importPath: component.importPath,
      props: component.props,
      branches: [...new Set(component.props.flatMap((p) => p.branches?.map((b) => b.name) ?? []))],
    },
    tokens: selectedTokens,
    examples,
    figures,
    assets,
    evidence,
    diagnostics,
  }
  const resolved = { ...bundle, fingerprint: hash(JSON.stringify(bundle)) }
  assertSchema(validate.bundle, resolved, `${page.slug} bundle`)
  if (write || checking) {
    outputs.set(
      resolve(root, "packages/@liquidify/react/dist/documentation", `${page.slug}.json`),
      Buffer.from(json(resolved)),
    )
    for (const [path, bytes] of outputs) {
      if (checking) {
        if (!bytes.equals(await readFile(path))) throw new Error(`Stale documentation output: ${path}`)
      } else {
        await mkdir(dirname(path), { recursive: true })
        await writeFile(path, bytes)
      }
    }
  }
  return {
    bundle: resolved,
    artifacts: Object.fromEntries(
      [...outputs].map(([path, bytes]) => [relative(resolve(root, "packages/@liquidify/react"), path), hash(bytes)]),
    ),
  }
}
export async function context(root, payload) {
  const validate = await schemas(root)
  for (const [path, fingerprint] of Object.entries(payload.artifacts))
    if (
      !path.startsWith("dist/documentation/") &&
      hash(await readFile(resolve(root, "packages/@liquidify/react", path))) !== fingerprint
    )
      throw new Error(`Stale runtime artifact: ${path}`)
  for (const [name, expected] of Object.entries(payload.dependencies)) {
    const dir = resolve(root, "packages", name),
      metadata = await readJson(resolve(dir, "dist/metadata.json"))
    verifyDependency(metadata, expected, await readJson(resolve(dir, "package.json")))
    for (const [path, fingerprint] of Object.entries(metadata.artifacts))
      if (hash(await readFile(resolve(dir, path))) !== fingerprint)
        throw new Error(`Stale dependency artifact: ${name}/${path}`)
  }
  const tokens = publicTokens(
    await readFile(resolve(root, "packages/@liquidify/tokens/build/web/ios/variables.css"), "utf8"),
  )
  return { validate, tokens }
}
export async function buildComponentDocumentation(root, payload, checking = false) {
  const { validate, tokens } = await context(root, payload)
  const inventory = await readJson(resolve(root, "docs/component-documentation/inventory.json"))
  const slugs = payload.components.map((c) => c.slug).sort()
  if (JSON.stringify(inventory.components) !== JSON.stringify(slugs))
    throw new Error(
      "Declared v1 inventory differs from public component catalog. Run docs:scaffold --all and review inventory changes.",
    )
  const records = [],
    artifacts = {}
  const stylesheet = await readFile(resolve(root, "docs/component-documentation/preview.css"))
  const stylesheetPath = resolve(root, "packages/@liquidify/react/dist/documentation/preview.css")
  if (checking) {
    if (!stylesheet.equals(await readFile(stylesheetPath))) throw new Error("Stale documentation preview stylesheet")
  } else {
    await mkdir(dirname(stylesheetPath), { recursive: true })
    await writeFile(stylesheetPath, stylesheet)
  }
  artifacts["dist/documentation/preview.css"] = hash(stylesheet)
  for (const component of payload.components) {
    const manifest = await readJson(resolve(root, "packages/@liquidify/react/package.json"))
    const target = manifest.exports[`./documentation/${component.slug}.json`]
    if (target === `./dist/documentation/templates/${component.slug}.json`) {
      const { resolveTemplate, templateContext } = await import("./template/build.mjs")
      const { bundle } = await resolveTemplate(await templateContext(root, payload), component, undefined, {
        buildMissingExamples: !checking,
      })
      records.push({
        slug: bundle.slug,
        title: bundle.contract.name,
        status: bundle.page.status,
        path: `./templates/${bundle.slug}.json`,
        canonical: `/docs/building-blocks/components/${bundle.slug}`,
        format: "liquidify-component-template",
        bundleSchemaVersion: bundle.schemaVersion,
        fingerprint: bundle.fingerprint,
        diagnostics: bundle.diagnostics,
      })
      if (!checking) {
        await rm(resolve(root, "packages/@liquidify/react/dist/documentation", `${component.slug}.json`), {
          force: true,
        })
        await rm(resolve(root, "packages/@liquidify/react/dist/documentation", component.slug), {
          recursive: true,
          force: true,
        })
      }
      continue
    }
    const { bundle, artifacts: files } = await resolvePage(root, payload, component, validate, tokens, {
      write: !checking,
      checking,
    })
    records.push({
      slug: bundle.slug,
      title: bundle.page.title,
      status: bundle.page.status,
      path: `./${bundle.slug}.json`,
      canonical: `/docs/building-blocks/components/${bundle.slug}`,
      format: "liquidify-component-page",
      bundleSchemaVersion: 3,
      fingerprint: bundle.fingerprint,
      diagnostics: bundle.diagnostics,
    })
    Object.assign(artifacts, files)
  }
  const data = {
    schemaVersion: 3,
    package: payload.package.name,
    version: payload.package.version,
    inventoryVersion: inventory.version,
    components: records,
  }
  const index = json({ ...data, fingerprint: hash(JSON.stringify(data)) }),
    path = resolve(root, "packages/@liquidify/react/dist/documentation/index.json")
  if (checking) {
    if ((await readFile(path, "utf8")) !== index) throw new Error("Stale documentation index")
  } else {
    await mkdir(dirname(path), { recursive: true })
    await writeFile(path, index)
  }
  artifacts["dist/documentation/index.json"] = hash(index)
  return artifacts
}
