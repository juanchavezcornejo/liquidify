import { readFile, realpath } from "node:fs/promises"
import { relative, resolve, sep } from "node:path"
import Ajv from "ajv"
import { assertSchema, assertUnique, hash, pngSize, readJson } from "../build.mjs"
import { compactProp } from "../contract.mjs"
import { factComponent, linkedSelections } from "../linked-components.mjs"

export const coreRoles = ["usage", "accessibility", "api", "customization", "related"]
export const walkBlocks = (blocks) => blocks.flatMap((block) => [block, ...walkBlocks(block.blocks ?? [])])
export const factKey = (ref) => JSON.stringify(ref)
export const contentHash = ({ review, status, ...content }) => hash(JSON.stringify(content))
export const seal = (value) => ({ ...value, fingerprint: hash(JSON.stringify(value)) })
export function verify(value, label = "template bundle") {
  const { fingerprint, ...payload } = value
  if (fingerprint !== hash(JSON.stringify(payload))) throw new Error(`${label}: fingerprint mismatch`)
}
export async function templateSchemas(root) {
  const source = await readJson(resolve(root, "docs/component-documentation/template.schema.json"))
  const bundle = await readJson(resolve(root, "docs/component-documentation/template-bundle.schema.json"))
  const catalog = await readJson(resolve(root, "docs/component-documentation/sources.schema.json"))
  const ajv = new Ajv({ allErrors: true, strict: true, allowUnionTypes: true })
  ajv.addSchema(catalog)
  ajv.addSchema(source)
  return { source: ajv.getSchema(source.$id), bundle: ajv.compile(bundle), catalog: ajv.getSchema(catalog.$id) }
}
export async function inside(base, path) {
  if (!path || path.includes("\\") || path.startsWith("/") || path.split("/").includes(".."))
    throw new Error(`Unsafe source path: ${path}`)
  const target = await realpath(resolve(base, path)),
    root = await realpath(base)
  if (!target.startsWith(root + sep)) throw new Error(`Source escapes documentation directory: ${path}`)
  return target
}
// A narrow scene can recompose the same figure for a separately registered mobile asset.
export async function mobileSceneSource(dir, figure) {
  if (!figure.mobile || !figure.source?.endsWith(".scene.json")) return
  const mobile = figure.source.replace(/\.scene\.json$/, "-mobile.scene.json")
  try {
    await inside(dir, mobile)
    return mobile
  } catch (error) {
    if (error.code !== "ENOENT") throw error
  }
}

export function safeHref(href) {
  // biome-ignore lint/suspicious/noControlCharactersInRegex: Reject control characters in authored URLs.
  if (!/^(https?:\/\/[^\s]+|\/(?!\/)[^\s]*|#[a-z][a-z0-9-]*)$/.test(href) || /[\u0000-\u0020\\]/.test(href))
    throw new Error(`Unsafe link: ${href}`)
  return href
}
export function inspectStructure(page, component, validate) {
  assertSchema(validate.source, page, `${page.slug} template`)
  if (page.slug !== component.slug) throw new Error("Template identity mismatch")
  linkedSelections(page, component)
  const blocks = page.sections.flatMap((s) => walkBlocks(s.blocks))
  const sections = [...page.sections, ...blocks.filter((b) => b.kind === "subsection")]
  const ids = sections.flatMap((s) => [s.id, ...(s.aliases ?? [])])
  assertUnique(ids, "template anchor")
  assertUnique(
    page.examples.map((x) => x.id),
    "template example",
  )
  assertUnique(
    page.figures.map((x) => x.id),
    "template figure",
  )
  assertUnique(
    page.props.map((x) => x.name),
    "prop selection",
  )
  assertUnique(
    page.tokens.map((x) => x.name),
    "token selection",
  )
  const core = page.sections.filter((s) => s.role !== "topic").map((s) => s.role)
  assertUnique(core, "core section")
  const ranks = core.map((role) => coreRoles.indexOf(role))
  if (ranks.some((rank, i) => i > 0 && rank < ranks[i - 1]))
    throw new Error("Core sections must follow Usage, Accessibility, API, Customization, Related order")
  let afterUsage = false,
    afterTopics = false
  for (const section of page.sections) {
    if (section.role === "usage") afterUsage = true
    else if (section.role === "topic") {
      if (!afterUsage || afterTopics) throw new Error("Topics belong between Usage and Accessibility")
    } else afterTopics = true
  }
  const examples = new Set(page.examples.map((e) => e.id)),
    figures = new Set(page.figures.map((f) => f.id)),
    props = new Set(component.props.map((p) => p.name))
  for (const selection of page.props) if (!props.has(selection.name)) throw new Error(`Unknown prop: ${selection.name}`)
  const referenceRoles = { props: "api", tokens: "customization", related: "related", resources: "related" }
  for (const section of page.sections)
    for (const block of walkBlocks(section.blocks)) {
      if (block.kind === "reference" && section.role !== referenceRoles[block.reference])
        throw new Error(`The ${block.reference} reference belongs in the ${referenceRoles[block.reference]} section`)
    }
  if (blocks.filter((block) => block.kind === "reference" && block.reference === "resources").length > 1)
    throw new Error("Developer resources must be rendered only once")
  const renderedExamples = [],
    renderedFigures = page.header.figure ? [page.header.figure] : [],
    galleryIds = []
  if (page.header.figure && !figures.has(page.header.figure))
    throw new Error(`Unknown heading figure: ${page.header.figure}`)
  for (const block of blocks) {
    if (block.kind === "example" || block.kind === "examples") {
      galleryIds.push(block.kind === "example" ? `preview-${block.id}` : (block.id ?? `preview-${block.ids.join("-")}`))
      for (const id of block.kind === "example" ? [block.id] : block.ids) {
        if (!examples.has(id)) throw new Error(`Unknown example: ${id}`)
        renderedExamples.push(id)
      }
    }
    if (block.kind === "figure") {
      if (!figures.has(block.id)) throw new Error(`Unknown figure: ${block.id}`)
      renderedFigures.push(block.id)
    }
    if (block.kind === "table" && block.rows.some((row) => row.length !== block.columns.length))
      throw new Error("Editorial table row has the wrong number of cells")
  }
  assertUnique(renderedExamples, "rendered example (heading IDs must be unique)")
  assertUnique(renderedFigures, "rendered figure")
  assertUnique(
    [
      ...ids,
      `${page.slug}-title`,
      "developer-resources",
      ...renderedExamples.map((id) => `${id}-heading`),
      ...renderedExamples.map((id) => `${id}-editor`),
      ...renderedFigures,
      ...galleryIds,
    ],
    "rendered ID",
  )
  for (const figure of page.figures) {
    if (figure.example && !examples.has(figure.example)) throw new Error(`Unknown figure example: ${figure.example}`)
    if (figure.kind === "capture" && !figure.example) throw new Error(`Capture ${figure.id} needs an example`)
    if (figure.kind === "diagram" && !figure.source) throw new Error(`Diagram ${figure.id} needs its production source`)
    if (figure.mobile && !figure.assets) throw new Error(`Mobile figure ${figure.id} needs desktop assets`)
  }
  function depth(blocks, n = 2) {
    for (const block of blocks) {
      if ((block.kind === "subsection" || block.kind === "note") && n >= 5)
        throw new Error("Subsections exceed the supported heading hierarchy")
      if (block.blocks) depth(block.blocks, n + (block.kind === "subsection" || block.kind === "note" ? 1 : 0))
    }
  }
  for (const section of page.sections) depth(section.blocks)
  const anchors = [
    ...ids,
    `${page.slug}-title`,
    ...renderedFigures,
    ...galleryIds,
    ...renderedExamples.flatMap((id) => [`${id}-heading`, `${id}-editor`]),
    ...(component.linkedComponents ?? []).map((member) => member.anchor),
  ]
  if (
    blocks.some((block) => block.kind === "reference" && block.reference === "resources") &&
    page.resources.some((resource) => resource.kind !== "storybook" || component.storyIds.length)
  )
    anchors.push("developer-resources")
  return { blocks, ids: anchors, core }
}
export function resolveFacts(page, component, tokens, importCode, anchors) {
  const facts = {}
  function visit(value) {
    if (!value || typeof value !== "object") return
    if (value.kind === "link" || typeof value.href === "string") {
      safeHref(value.href)
      if (value.href.startsWith("#") && !anchors.includes(value.href.slice(1)))
        throw new Error(`Unknown anchor: ${value.href}`)
    }
    if (value.kind === "fact") {
      const ref = value.reference
      let result
      if (ref.kind === "import") result = importCode
      else if (ref.kind === "token") {
        result = tokens.get(ref.name)?.[ref.selector]
        if (result === undefined) throw new Error(`Unknown public token or selector: ${ref.name} ${ref.selector}`)
      } else {
        const prop = factComponent(component, ref).props.find((p) => p.name === ref.name)
        if (!prop) throw new Error(`Unknown fact prop: ${ref.name}`)
        const summary = compactProp(prop)
        result =
          ref.field === "type"
            ? summary.type
            : ref.field === "default"
              ? (summary.defaultValue ?? "Unspecified").replace(/^`([^`]+)`$/, "$1")
              : summary.requirement[0].toUpperCase() + summary.requirement.slice(1)
      }
      facts[factKey(ref)] = result
    }
    for (const child of Object.values(value))
      if (Array.isArray(child)) child.forEach(visit)
      else if (child && typeof child === "object") visit(child)
  }
  visit(page)
  return facts
}
export function imageDimensions(bytes, path) {
  if (path.endsWith(".png")) return pngSize(bytes)
  if (!path.endsWith(".svg")) throw new Error(`Unsupported figure format: ${path}`)
  const svg = bytes.toString("utf8")
  if (
    /<(?:script|foreignObject|iframe|image)\b|\son\w+\s*=|(?:href|url)\s*[=(]\s*["']?(?!#)|<!ENTITY|<!DOCTYPE/iu.test(
      svg,
    )
  )
    throw new Error(`Unsafe SVG figure: ${path}`)
  const tag = svg.match(/<svg\b[^>]*>/u)?.[0] ?? ""
  const width = Number(tag.match(/\bwidth="([\d.]+)"/u)?.[1]),
    height = Number(tag.match(/\bheight="([\d.]+)"/u)?.[1])
  if (!width || !height) throw new Error(`SVG needs explicit dimensions: ${path}`)
  return { width, height }
}
/** Collect only explicit local source imports. All hashes bind the files shown in the editor. */
export async function exampleFiles(dir, entry) {
  dir = await realpath(dir)
  const files = {}
  async function load(path) {
    if (files[path] !== undefined) return
    const absolute = await inside(dir, path),
      code = await readFile(absolute, "utf8")
    files[path] = code
    const imports = [
      ...code.matchAll(/(?:\bfrom\s*|\bimport\s*(?:\(\s*)?|@import\s*)(?:url\(\s*)?["']([^"']+)["']/g),
    ].map((m) => m[1])
    for (const specifier of imports.filter((i) => i.startsWith("."))) {
      const candidate = relative(dir, resolve(absolute, "..", specifier))
        .split(sep)
        .join("/")
      const candidates = /\.(?:[cm]?[jt]sx?|css|json)$/.test(candidate)
        ? [candidate]
        : [`${candidate}.tsx`, `${candidate}.ts`, `${candidate}.jsx`, `${candidate}.js`, `${candidate}/index.tsx`]
      let found
      for (const file of candidates)
        try {
          await inside(dir, file)
          found = file
          break
        } catch (error) {
          if (error.code !== "ENOENT") throw error
        }
      if (!found) throw new Error(`Unresolved local example import: ${specifier}`)
      await load(found)
    }
    if (/\bimport\s*\(\s*[^"'\s]/.test(code) || /\brequire\s*\(/.test(code))
      throw new Error(`Example ${path}: use static imports so all sources can be fingerprinted`)
  }
  await load(entry)
  return files
}

export { compactProp } from "../contract.mjs"
