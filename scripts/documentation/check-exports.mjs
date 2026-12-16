/** Library-owned, package-only documentation validation. No repair or file writes. */
import { createHash } from "node:crypto"
import { access, readFile } from "node:fs/promises"
import { createRequire } from "node:module"
import { isAbsolute, relative, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { propDisplayTypes } from "./api-types.mjs"
import { validateArtworkReference } from "./artwork-reference.mjs"
import { checkApiBundle, checkLinkedApiBundle } from "./check-api.mjs"
import { compactProp } from "./contract.mjs"
import { resolveResearch } from "./template/sources.mjs"

const hash = (value) => createHash("sha256").update(value).digest("hex")
const json = async (path) => JSON.parse(await readFile(path, "utf8"))
const equal = (a, b) => JSON.stringify(a) === JSON.stringify(b)
function safe(base, path) {
  if (typeof path !== "string" || path.includes("\\") || path.split("/").includes("..") || isAbsolute(path))
    throw new Error(`Unsafe artifact path: ${path}`)
  const full = resolve(base, path)
  if (relative(base, full).startsWith("..")) throw new Error(`Escaping artifact path: ${path}`)
  return full
}
function fingerprint(value, label) {
  const { fingerprint, ...payload } = value
  if (hash(JSON.stringify(payload)) !== fingerprint) throw new Error(`${label}: fingerprint mismatch`)
}
const walk = (blocks) => blocks.flatMap((block) => [block, ...walk(block.blocks ?? [])])
function unique(ids, label) {
  if (new Set(ids).size !== ids.length) throw new Error(`Duplicate ${label}`)
}
function publicTokens(css) {
  const out = new Map()
  for (const rule of css.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/([^{}]+)\{([^{}]*)\}/g))
    for (const d of rule[2].matchAll(/(--lq-[a-zA-Z0-9-]+)\s*:\s*([^;{}]+);/g)) {
      const values = out.get(d[1]) ?? {}
      values[rule[1].trim()] = d[2].trim()
      out.set(d[1], values)
    }
  return out
}
function templateReferences(bundle, component, tokens, catalog, apiEvidence) {
  fingerprint(bundle.evidence, "template evidence")
  const p = bundle.page,
    blocks = p.sections.flatMap((s) => walk(s.blocks))
  unique(
    p.props.map((x) => x.name),
    "property selections",
  )
  unique(
    p.tokens.map((x) => x.name),
    "token selections",
  )
  unique(
    p.examples.map((x) => x.id),
    "example IDs",
  )
  unique(
    p.figures.map((x) => x.id),
    "figure IDs",
  )
  const anchors = [
    `${p.slug}-title`,
    ...p.sections.flatMap((s) => [s.id, ...(s.aliases ?? [])]),
    ...blocks.filter((b) => b.kind === "subsection").flatMap((s) => [s.id, ...(s.aliases ?? [])]),
    ...(component.linkedComponents ?? []).map((member) => member.anchor),
  ]
  const usedExamples = [],
    usedFigures = p.header.figure ? [p.header.figure] : []
  for (const b of blocks) {
    if (b.kind === "example" || b.kind === "examples") {
      const ids = b.kind === "example" ? [b.id] : b.ids
      usedExamples.push(...ids)
      anchors.push(b.kind === "example" ? `preview-${b.id}` : (b.id ?? `preview-${ids.join("-")}`))
    }
    if (b.kind === "figure") usedFigures.push(b.id)
    if (b.kind === "table" && b.rows.some((r) => r.length !== b.columns.length))
      throw new Error("Editorial table cell count mismatch")
  }
  unique(usedExamples, "rendered examples")
  unique(usedFigures, "rendered figures")
  for (const id of usedExamples) {
    if (!p.examples.some((e) => e.id === id) || !bundle.examples[id]) throw new Error(`Unknown example: ${id}`)
    anchors.push(`${id}-heading`, `${id}-editor`)
  }
  for (const id of usedFigures) {
    if (!p.figures.some((f) => f.id === id)) throw new Error(`Unknown figure: ${id}`)
    anchors.push(id)
  }
  if (blocks.some((b) => b.reference === "resources") && bundle.resources.length) anchors.push("developer-resources")
  unique(anchors, "rendered anchors")
  const roles = p.sections.filter((s) => s.role !== "topic").map((s) => s.role)
  unique(roles, "core sections")
  const order = ["usage", "accessibility", "api", "customization", "related"]
  if (roles.some((r, i) => i && order.indexOf(r) < order.indexOf(roles[i - 1])))
    throw new Error("Core section order mismatch")
  let usage = false,
    after = false
  for (const s of p.sections) {
    if (s.role === "usage") usage = true
    else if (s.role === "topic") {
      if (!usage || after) throw new Error("Topics belong between Usage and Accessibility")
    } else after = true
  }
  const placements = { props: "api", tokens: "customization", related: "related", resources: "related" }
  const references = []
  for (const s of p.sections)
    for (const b of walk(s.blocks))
      if (b.kind === "reference") {
        if (s.role !== placements[b.reference]) throw new Error("Generated reference in incorrect section")
        references.push(b.reference)
      }
  if (references.filter((r) => r === "resources").length > 1) throw new Error("Duplicate developer resources")
  if (bundle.schemaVersion >= 4) {
    const errors = checkApiBundle(bundle, component, apiEvidence)
    if (errors.length)
      throw new Error(
        errors
          .map(
            (d) =>
              `${d.component}.${d.property} [${d.code}]: actual ${JSON.stringify(d.actual)}; expected ${JSON.stringify(d.expected)}`,
          )
          .join("; "),
      )
  }
  const props = p.props.map((s) => {
    const prop = component.props.find((p) => p.name === s.name)
    if (!prop) throw new Error(`Unknown property: ${s.name}`)
    return {
      ...compactProp(prop),
      ...(bundle.schemaVersion >= 4 ? { displayTypes: propDisplayTypes(prop, apiEvidence) } : {}),
    }
  })
  if (!equal(props, bundle.contract.props)) throw new Error("Generated property facts do not match callable metadata")
  for (const t of bundle.tokens) {
    if (!tokens.has(t.name) || !equal(t.values, tokens.get(t.name)))
      throw new Error(`Unresolved or overridden public token: ${t.name}`)
  }
  for (const t of p.tokens)
    if (!bundle.tokens.some((x) => x.name === t.name)) throw new Error(`Unresolved selected token: ${t.name}`)
  if (bundle.importCode !== `import { ${component.name} } from "${component.importPath}";`)
    throw new Error("Import does not match exported component")
  const expectedFacts = {}
  function visit(v) {
    if (!v || typeof v !== "object") return
    if (typeof v.href === "string") {
      if (
        !/^(https?:\/\/[^\s]+|\/(?!\/)[^\s]*|#[a-z][a-z0-9-]*)$/.test(v.href) ||
        [...v.href].some((character) => character.codePointAt(0) <= 0x20 || character === "\\")
      )
        throw new Error("Unsafe link")
      if (v.href.startsWith("#") && !anchors.includes(v.href.slice(1))) throw new Error(`Unknown anchor: ${v.href}`)
    }
    if (v.kind === "fact") {
      const r = v.reference
      let value
      if (r.kind === "import") value = bundle.importCode
      else if (r.kind === "token") value = tokens.get(r.name)?.[r.selector]
      else {
        const owner = r.member ? component.linkedComponents?.find((member) => member.member === r.member) : component
        const raw = owner?.props.find((p) => p.name === r.name)
        if (raw) {
          const prop = compactProp(raw)
          value =
            r.field === "type"
              ? prop.type
              : r.field === "default"
                ? (prop.defaultValue ?? "Unspecified").replace(/^`([^`]+)`$/, "$1")
                : prop.requirement[0].toUpperCase() + prop.requirement.slice(1)
        }
      }
      if (value === undefined) throw new Error("Unresolved generated fact")
      expectedFacts[JSON.stringify(r)] = value
    }
    for (const x of Object.values(v))
      if (Array.isArray(x)) x.forEach(visit)
      else if (x && typeof x === "object") visit(x)
  }
  visit(p)
  if (!equal(expectedFacts, bundle.facts)) throw new Error("Resolved fact payload mismatch")
  for (const e of p.examples) {
    const built = bundle.examples[e.id]
    if (
      !built ||
      built.code !== built.files[e.source] ||
      built.source !== e.source ||
      built.sha256 !== hash(JSON.stringify(built.files))
    )
      throw new Error(`Example source mismatch: ${e.id}`)
    for (const path of Object.keys(built.files)) safe("/documentation", path)
  }
  const pending = []
  if (bundle.schemaVersion >= 3) {
    const resolved = resolveResearch(p, catalog)
    if (
      !equal(bundle.related, resolved.related) ||
      !equal(bundle.research, resolved.research) ||
      bundle.evidence.sources["generated:research"] !== resolved.fingerprint
    )
      throw new Error("Resolved research links or source evidence mismatch")
    pending.push(...resolved.diagnostics)
  }
  for (const e of p.examples)
    for (const file of ["app.js", "app.css", "index.html"])
      if (!bundle.assets[`/component-documentation/templates/${p.slug}/examples/${e.id}/${file}`])
        pending.push(`Example ${e.id}: missing compiled ${file}`)
  for (const f of p.figures) {
    if (f.kind === "capture" && !bundle.examples[f.example]) throw new Error(`Unknown capture source: ${f.id}`)
    const resolved = bundle.figures[f.id]
    if (!resolved) {
      if (f.required) pending.push(`Figure ${f.id}: assets are required`)
      continue
    }
    for (const size of ["assets", "mobile"])
      if (f[size]) {
        const asset = size === "assets" ? resolved.asset : resolved.asset.mobile
        if (!asset) throw new Error(`Missing figure size mapping: ${f.id}/${size}`)
        for (const theme of ["light", "dark"]) {
          const key = theme === "light" ? "src" : "darkSrc",
            url = `/component-documentation/templates/${p.slug}/${f[size][theme].source}`
          if (asset[key] !== url || !bundle.assets[url])
            throw new Error(`Mismatched figure asset: ${f.id}/${size}/${theme}`)
        }
        if (asset.width !== f[size].light.width || asset.height !== f[size].light.height)
          throw new Error(`Mismatched figure dimensions: ${f.id}`)
      }
    if (f.kind === "retained") pending.push(`Figure ${f.id}: retained evidence remains pending`)
    else if (f.kind === "reference") {
      validateArtworkReference(f, resolved.provenance, bundle.assets, p.slug)
      pending.push(`Figure ${f.id}: provisional artwork for ${resolved.provenance.ticket}`)
    } else if (!resolved.provenance || resolved.provenance.evidence !== bundle.evidence.fingerprint)
      pending.push(`Figure ${f.id}: stale capture evidence`)
  }
  const { review, status, ...content } = p
  if (
    !review ||
    review.evidence !== bundle.evidence.fingerprint ||
    review.content !== hash(JSON.stringify(content)) ||
    review.figures !== hash(JSON.stringify(bundle.figures))
  )
    pending.push("Editorial review is not current")
  if (p.status === "ready" && pending.length) throw new Error(pending.join("; "))
  return [
    ...pending,
    ...p.examples
      .filter(
        (e) =>
          !usedExamples.includes(e.id) &&
          !p.figures.some((f) => f.kind === "capture" && f.example === e.id && usedFigures.includes(f.id)),
      )
      .map((e) => `Unused example: ${e.id}`),
    ...p.figures.filter((f) => !usedFigures.includes(f.id)).map((f) => `Unused figure: ${f.id}`),
  ]
}
export async function checkDocumentationExports({ packageRoot, sourceRoot, slugs, requireReady = false } = {}) {
  const issues = [],
    pages = []
  const add = (severity, code, path, message) => issues.push({ severity, code, path, message })
  try {
    packageRoot = resolve(packageRoot)
    const require = createRequire(import.meta.url)
    const validators = require(resolve(packageRoot, "dist/documentation/validators.cjs"))
    const schema = (key, value, label) => {
      if (!validators[key](value))
        throw new Error(
          `${label}: ${validators[key].errors.map((e) => `${e.instancePath || "/"} ${e.message}`).join("; ")}`,
        )
    }
    const manifest = await json(resolve(packageRoot, "package.json")),
      metadata = await json(resolve(packageRoot, "dist/metadata.json"))
    fingerprint(metadata, "metadata")
    for (const [path, digest] of Object.entries(metadata.artifacts)) {
      if (hash(await readFile(safe(packageRoot, path))) !== digest) throw new Error(`Stale package artifact: ${path}`)
    }
    for (const [name, expected] of Object.entries(metadata.dependencies)) {
      if (!/^@liquidify\/[a-z-]+$/.test(name)) throw new Error("Unsafe dependency identity")
      const depRoot = resolve(packageRoot, "..", name.split("/")[1])
      const dep = await json(resolve(depRoot, "dist/metadata.json"))
      fingerprint(dep, name)
      if (dep.fingerprint !== expected.fingerprint || dep.package.version !== expected.version)
        throw new Error(`Mismatched dependency: ${name}`)
      for (const [path, digest] of Object.entries(dep.artifacts))
        if (hash(await readFile(safe(depRoot, path))) !== digest)
          throw new Error(`Stale dependency artifact: ${name}/${path}`)
    }
    const index = await json(resolve(packageRoot, "dist/documentation/index.json"))
    schema("index", index, "documentation index")
    fingerprint(index, "documentation index")
    const templateIndex = await json(resolve(packageRoot, "dist/documentation/templates/index.json"))
    schema("templateIndex", templateIndex, "template index")
    fingerprint(templateIndex, "template index")
    const ids = metadata.components.map((c) => c.slug).sort()
    for (const [label, records] of [
      ["documentation", index.components],
      ["template", templateIndex.components],
    ]) {
      unique(
        records.map((r) => r.slug),
        `${label} inventory`,
      )
      if (!equal(ids, records.map((r) => r.slug).sort()))
        throw new Error(`${label} inventory differs from component exports`)
    }
    if (
      index.package !== manifest.name ||
      index.version !== manifest.version ||
      templateIndex.package.name !== manifest.name ||
      templateIndex.package.version !== manifest.version
    )
      throw new Error("Documentation package identity mismatch")
    const apiEvidence = await json(resolve(packageRoot, "dist/documentation/api-type-evidence.json"))
    const catalog = await json(resolve(packageRoot, "dist/documentation/templates/sources.json"))
    schema("catalog", catalog, "Apple source catalog")
    const tokens = publicTokens(await readFile(resolve(packageRoot, "../tokens/build/web/ios/variables.css"), "utf8"))
    const requested = slugs?.length ? slugs : ids
    for (const slug of requested) if (!ids.includes(slug)) throw new Error(`Unknown component: ${slug}`)
    const checks = new Map()
    for (const record of index.components.filter((r) => requested.includes(r.slug)))
      checks.set(`${record.slug}:${record.format}`, { record, format: record.format })
    for (const record of templateIndex.components.filter(
      (r) => requested.includes(r.slug) && r.status !== "not authored",
    ))
      checks.set(`${record.slug}:liquidify-component-template`, { record, format: "liquidify-component-template" })
    for (const { record, format } of checks.values()) {
      const slug = record.slug,
        isTemplate = format === "liquidify-component-template",
        path = `dist/documentation/${isTemplate ? "templates/" : ""}${slug}.json`
      try {
        const bundle = await json(safe(packageRoot, path))
        schema(
          isTemplate
            ? bundle.schemaVersion === 4
              ? "bundleV4"
              : bundle.schemaVersion === 3
                ? "bundleV3"
                : bundle.schemaVersion === 2
                  ? "bundleV2"
                  : "bundle"
            : "legacyBundle",
          bundle,
          path,
        )
        fingerprint(bundle, path)
        if (
          bundle.slug !== slug ||
          bundle.fingerprint !== record.fingerprint ||
          bundle.page.status !== record.status ||
          !equal(bundle.diagnostics, record.diagnostics)
        )
          throw new Error("Index and bundle disagree")
        const canonical = index.components.find((r) => r.slug === slug)
        if (canonical.canonical !== `/docs/building-blocks/components/${slug}`)
          throw new Error("Canonical URL mismatch")
        if (canonical.format === format) {
          if (
            canonical.path !== `./${isTemplate ? "templates/" : ""}${slug}.json` ||
            canonical.bundleSchemaVersion !== bundle.schemaVersion
          )
            throw new Error("Canonical index format/path mismatch")
          const key = `./documentation/${slug}.json`
          const target = manifest.exports[key]
          if (target !== `./${path}`) throw new Error(`Package export does not target canonical bundle: ${key}`)
        }
        const component = metadata.components.find((c) => c.slug === slug)
        if (
          ((isTemplate && bundle.schemaVersion >= 5) || (!isTemplate && bundle.schemaVersion >= 3)) &&
          checkLinkedApiBundle(bundle, component, apiEvidence.components).length
        )
          throw new Error("Linked component contracts differ from exported callables")
        const additional = isTemplate
          ? templateReferences(bundle, component, tokens, catalog, apiEvidence.components[slug])
          : []
        for (const [url, a] of Object.entries(bundle.assets)) {
          if (
            !url.startsWith(`/component-documentation/${isTemplate ? "templates/" : ""}${slug}/`) ||
            !a.path.startsWith(`dist/documentation/${isTemplate ? "templates/" : ""}${slug}/`)
          )
            throw new Error("Mismatched asset ownership")
          const bytes = await readFile(safe(packageRoot, a.path))
          if (hash(bytes) !== a.sha256 || bytes.length !== a.bytes) throw new Error(`Asset hash mismatch: ${url}`)
        }
        for (const [path, digest] of Object.entries(bundle.evidence.artifacts)) {
          const expected = path.startsWith("dependency:")
            ? metadata.dependencies[path.slice(11)]?.fingerprint
            : metadata.artifacts[path]
          if (expected !== digest) throw new Error(`Stale bundle evidence: ${path}`)
        }
        if (sourceRoot) {
          const sourcePath = resolve(
            sourceRoot,
            "docs/components",
            slug,
            "documentation",
            isTemplate ? "template.json" : "page.json",
          )
          const source = await json(sourcePath)
          schema(isTemplate ? "source" : "legacySource", source, `${slug} source`)
          if (!equal(source, bundle.page)) throw new Error("Authoring source differs from exported page")
          for (const [path, digest] of Object.entries(bundle.evidence.sources)) {
            if (path === "generated:research") {
              const localCatalog = await json(resolve(sourceRoot, "docs/component-documentation/sources.json"))
              if (resolveResearch(source, localCatalog).fingerprint !== digest)
                throw new Error("Stale research evidence")
            } else if (path === "generated:api-display") {
              if (
                hash(
                  JSON.stringify(
                    bundle.page.props.map(({ name }) =>
                      propDisplayTypes(
                        component.props.find((p) => p.name === name),
                        apiEvidence.components[slug],
                      ),
                    ),
                  ),
                ) !== digest
              )
                throw new Error("Stale API display evidence")
            } else if (path === "generated:api-type-evidence") {
              if (hash(JSON.stringify(apiEvidence.components[slug])) !== digest)
                throw new Error("Stale API type evidence")
            } else if (path === "generated:callable-contract") {
              if (hash(JSON.stringify(component.props)) !== digest) throw new Error("Stale callable contract")
            } else if (path === "generated:linked-callable-contracts") {
              if (hash(JSON.stringify(component.linkedComponents ?? [])) !== digest)
                throw new Error("Stale linked callable contracts")
            } else if (path === "generated:linked-api-evidence") {
              if (
                hash(
                  JSON.stringify(
                    Object.fromEntries(
                      (component.linkedComponents ?? []).map((member) => [
                        member.member,
                        apiEvidence.components[`${slug}.${member.member}`] ?? {},
                      ]),
                    ),
                  ),
                ) !== digest
              )
                throw new Error("Stale linked API evidence")
            } else if (!path.startsWith("generated:") && hash(await readFile(safe(sourceRoot, path))) !== digest)
              throw new Error(`Stale source evidence: ${path}`)
          }
        }
        const diagnostics = [...new Set([...bundle.diagnostics, ...additional])].sort()
        if (record.status === "ready" && diagnostics.length) throw new Error("Ready page contains pending diagnostics")
        for (const message of diagnostics)
          add("warning", "pending", `${slug}/${isTemplate ? "template" : "legacy"}`, message)
        if (requireReady && record.status !== "ready") add("error", "not-ready", slug, "Page has not completed review")
        pages.push({ slug, format, status: record.status })
      } catch (error) {
        add("error", "invalid-export", path, error.message)
      }
    }
    if (requireReady)
      for (const r of templateIndex.components.filter((r) => requested.includes(r.slug) && r.status === "not authored"))
        add("error", "not-authored", r.slug, "Template has not been authored")
  } catch (error) {
    add("error", "invalid-package", "package", error.message)
  }
  issues.sort((a, b) => `${a.path}\0${a.code}\0${a.message}`.localeCompare(`${b.path}\0${b.code}\0${b.message}`, "en"))
  pages.sort((a, b) => `${a.slug}:${a.format}`.localeCompare(`${b.slug}:${b.format}`, "en"))
  return { valid: !issues.some((x) => x.severity === "error"), pages, diagnostics: issues }
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2),
    at = (flag) => (args.includes(flag) ? args[args.indexOf(flag) + 1] : undefined)
  const packageRoot = at("--package") ?? resolve(process.cwd(), "packages/@liquidify/react")
  let sourceRoot = at("--source")
  if (!sourceRoot && !at("--package")) {
    try {
      await access(resolve(process.cwd(), "docs/component-documentation"))
      sourceRoot = process.cwd()
    } catch {}
  }
  const values = new Set([at("--package"), at("--source")].filter(Boolean))
  const slugs = args.filter((a) => !a.startsWith("--") && !values.has(a))
  const result = await checkDocumentationExports({
    packageRoot,
    sourceRoot,
    slugs,
    requireReady: args.includes("--require-ready"),
  })
  console.log(
    args.includes("--json")
      ? JSON.stringify(result, null, 2)
      : [
          `${result.valid ? "Valid" : "Invalid"} documentation exports: ${result.pages.length} bundles`,
          ...result.diagnostics.map((d) => `${d.severity} ${d.path} [${d.code}]: ${d.message}`),
        ].join("\n"),
  )
  if (!result.valid) process.exitCode = 1
}
