import { access, mkdir, readFile, rm, writeFile } from "node:fs/promises"
import { dirname, relative, resolve } from "node:path"
import { propDisplayTypes } from "../api-types.mjs"
import { validateArtworkReference } from "../artwork-reference.mjs"
import { assertSchema, context, evidenceDiagnostic, hash, json, pageDirectory, readJson } from "../build.mjs"
import { resolveLinkedComponents } from "../linked-components.mjs"
import {
  compactProp,
  contentHash,
  coreRoles,
  exampleFiles,
  imageDimensions,
  inside,
  inspectStructure,
  mobileSceneSource,
  resolveFacts,
  seal,
  templateSchemas,
} from "./model.mjs"
import { resolveResearch } from "./sources.mjs"
import { componentTokens, declarationSource } from "./tokens.mjs"

export const templateOutput = (root) => resolve(root, "packages/@liquidify/react/dist/documentation/templates")
export async function templateContext(root, payload) {
  payload ??= await readJson(resolve(root, "packages/@liquidify/react/dist/metadata.json"))
  const { tokens } = await context(root, payload)
  return {
    root,
    payload,
    tokens,
    storyDestinations: await readJson(resolve(root, "apps/playground/public/component-stories.json")),
    apiTypes: await readJson(resolve(root, "packages/@liquidify/react/dist/documentation/api-type-evidence.json")),
    catalog: await readJson(resolve(root, "docs/component-documentation/sources.json")),
    validate: await templateSchemas(root),
  }
}
export async function exists(path) {
  try {
    await access(path)
    return true
  } catch (error) {
    if (error.code === "ENOENT") return false
    throw error
  }
}
export async function prepareTemplate(ctx, component, page) {
  const { root, payload, tokens, validate } = ctx,
    dir = pageDirectory(root, component.slug)
  page ??= await readJson(resolve(dir, "template.json"))
  const structure = inspectStructure(page, component, validate)
  const importCode = `import { ${component.name} } from "${component.importPath}";`
  const facts = resolveFacts(page, component, tokens, importCode, structure.ids)
  assertSchema(validate.catalog, ctx.catalog, "Apple source catalog")
  const research = resolveResearch(page, ctx.catalog)
  const examples = {},
    sources = {}
  for (const example of page.examples) {
    const files = await exampleFiles(dir, example.source)
    examples[example.id] = {
      source: example.source,
      code: files[example.source],
      files,
      sha256: hash(JSON.stringify(files)),
    }
    for (const [path, code] of Object.entries(files)) sources[relative(root, resolve(dir, path))] = hash(code)
  }
  for (const path of [
    component.sourcePath,
    component.specPath,
    "docs/component-documentation/template.schema.json",
    "docs/component-documentation/template-bundle.schema.json",
    "docs/component-documentation/template.types.d.ts",
    ...(component.linkedComponents ?? []).flatMap((member) => [member.sourcePath, member.specPath]),
  ].filter(Boolean))
    sources[path] = hash(await readFile(resolve(root, path)))
  for (const figure of page.figures)
    if (figure.source) {
      for (const source of [figure.source, await mobileSceneSource(dir, figure)].filter(Boolean)) {
        const files = await exampleFiles(dir, source)
        for (const [path, code] of Object.entries(files)) sources[relative(root, resolve(dir, path))] = hash(code)
      }
    }
  sources["generated:api-display"] = hash(
    JSON.stringify(
      page.props.map(({ name }) =>
        propDisplayTypes(
          component.props.find((p) => p.name === name),
          ctx.apiTypes.components[component.slug],
        ),
      ),
    ),
  )
  sources["generated:api-type-evidence"] = hash(JSON.stringify(ctx.apiTypes.components[component.slug]))
  sources["generated:callable-contract"] = hash(JSON.stringify(component.props))
  sources["generated:linked-callable-contracts"] = hash(JSON.stringify(component.linkedComponents ?? []))
  sources["generated:linked-api-evidence"] = hash(
    JSON.stringify(
      Object.fromEntries(
        (component.linkedComponents ?? []).map((member) => [
          member.member,
          ctx.apiTypes.components[`${component.slug}.${member.member}`] ?? {},
        ]),
      ),
    ),
  )
  // Shared CSS is part of every example build. A stylesheet change invalidates all template receipts.
  const artifacts = Object.fromEntries(
    Object.entries(payload.artifacts).filter(([path]) => !path.startsWith("dist/documentation/")),
  )
  for (const [name, dependency] of Object.entries(payload.dependencies))
    artifacts[`dependency:${name}`] = dependency.fingerprint
  const usage = await componentTokens(root, component, tokens)
  Object.assign(sources, usage.sources)
  sources["generated:token-usage"] = hash(JSON.stringify({ names: usage.names, diagnostics: usage.diagnostics }))
  sources["generated:research"] = research.fingerprint
  const evidence = seal({ artifacts, sources })
  for (const { name } of page.tokens) {
    if (!tokens.has(name))
      throw new Error(`Unresolved public token: ${name}. Internal variables and prefixes cannot be selected.`)
    if (!usage.names.includes(name)) throw new Error(`Token is not used by ${component.name}: ${name}`)
  }
  const ordered = [
    ...page.tokens.map(({ name }) => name),
    ...usage.names.filter((name) => !page.tokens.some((t) => t.name === name)),
  ]
  const selectedTokens = ordered.map((name) => ({ name, values: tokens.get(name), package: "@liquidify/tokens" }))
  const resources = []
  const primaryId = ctx.storyDestinations[component.slug]
  const storyHref = (id) => `/playground/index.html?path=/story/${id}`
  const declared = [...page.resources]
  if (primaryId && !declared.some((resource) => resource.kind === "storybook")) declared.push({ kind: "storybook" })
  for (const resource of declared) {
    if (resource.kind === "source") {
      let sourcePath = component.sourcePath
      if (sourcePath.endsWith(".d.ts")) {
        const source = await declarationSource(root, resolve(root, sourcePath))
        if (!source) throw new Error(`Cannot resolve repository source for ${component.slug} from ${sourcePath}`)
        sourcePath = relative(root, source).replaceAll("\\", "/")
      }
      resources.push({
        title: "Source",
        href: `https://github.com/juanchavezcornejo/liquidify/blob/main/${sourcePath}`,
      })
    } else if (resource.kind === "storybook") {
      if (!primaryId) throw new Error(`Missing canonical Storybook destination for ${component.slug}`)
      resources.push({ title: "Storybook", href: storyHref(primaryId) })
    } else resources.push({ title: resource.title, href: resource.href })
  }
  for (const member of component.linkedComponents ?? []) {
    const id = ctx.storyDestinations[`${component.slug}#${member.anchor}`]
    if (id)
      resources.push({ title: `${member.usageName} in Storybook`, href: storyHref(id), memberAnchor: member.anchor })
  }
  return {
    page,
    component,
    structure,
    dir,
    examples,
    evidence,
    importCode,
    facts,
    selectedTokens,
    resources,
    tokenDiagnostics: usage.diagnostics,
    research,
  }
}
export async function resolveTemplate(ctx, component, page, { buildMissingExamples = false } = {}) {
  const prepared = await prepareTemplate(ctx, component, page)
  const { root, payload, validate } = ctx
  const { dir, examples, evidence, structure, importCode, facts, selectedTokens, resources, tokenDiagnostics } =
    prepared
  page = prepared.page
  const diagnostics = [...tokenDiagnostics, ...prepared.research.diagnostics],
    assets = {},
    figures = {},
    outputs = new Map()
  async function asset(source, path) {
    const bytes = await readFile(source),
      url = `/component-documentation/templates/${page.slug}/${path}`
    assets[url] = {
      path: `dist/documentation/templates/${page.slug}/${path}`,
      sha256: hash(bytes),
      bytes: bytes.length,
    }
    outputs.set(resolve(templateOutput(root), page.slug, path), bytes)
    return url
  }
  // Clean checkouts have no example cache. Only builds may populate it.
  // Existing receipts must still pass the source, evidence and file checks below.
  if (
    buildMissingExamples &&
    page.examples.length &&
    !(await exists(resolve(root, ".cache/documentation-templates", page.slug)))
  ) {
    const { compileTemplateExamples } = await import("./examples.mjs")
    await compileTemplateExamples(ctx, component, page)
  }
  for (const example of page.examples) {
    const cache = resolve(root, ".cache/documentation-templates", page.slug, example.id)
    try {
      const receipt = await readJson(resolve(cache, "receipt.json"))
      if (receipt.evidence !== evidence.fingerprint || receipt.source !== examples[example.id].sha256)
        throw new Error("stale source or component evidence")
      for (const [path, fingerprint] of Object.entries(receipt.files)) {
        const source = await inside(cache, path)
        if (hash(await readFile(source)) !== fingerprint) throw new Error("compiled asset fingerprint mismatch")
        await asset(source, `examples/${example.id}/${path}`)
      }
    } catch (error) {
      diagnostics.push(
        `Example ${example.id}: run docs:examples --template ${page.slug} (${evidenceDiagnostic(root, error)})`,
      )
    }
  }
  for (const figure of page.figures) {
    if (!figure.assets) {
      if (figure.required) diagnostics.push(`Figure ${figure.id}: assets are required`)
      continue
    }
    const resolved = {}
    for (const size of ["assets", "mobile"]) {
      if (!figure[size]) continue
      const dimensions = figure[size].light
      if (figure[size].dark.width !== dimensions.width || figure[size].dark.height !== dimensions.height)
        throw new Error(`Figure ${figure.id}: theme dimensions differ`)
      const urls = {}
      for (const theme of ["light", "dark"]) {
        const definition = figure[size][theme]
        let path
        try {
          path = await inside(dir, definition.source)
        } catch (error) {
          if (error.code !== "ENOENT") throw error
          diagnostics.push(`Figure ${figure.id}: missing ${size}/${theme} asset ${definition.source}`)
          continue
        }
        const bytes = await readFile(path),
          sizeOf = imageDimensions(bytes, path)
        if (sizeOf.width !== definition.width || sizeOf.height !== definition.height) {
          if (figure.kind === "retained")
            diagnostics.push(
              `Figure ${figure.id}: retained ${size}/${theme} display dimensions ${definition.width}x${definition.height}; intrinsic asset is ${sizeOf.width}x${sizeOf.height}. Review before promotion.`,
            )
          else throw new Error(`Figure ${figure.id}: ${size}/${theme} dimensions mismatch`)
        }
        urls[theme] = await asset(path, definition.source)
      }
      if (urls.light && urls.dark)
        resolved[size] = { src: urls.light, darkSrc: urls.dark, width: dimensions.width, height: dimensions.height }
    }
    if (!resolved.assets || (figure.mobile && !resolved.mobile)) continue
    let provenance
    if (figure.kind === "reference") {
      provenance = await readJson(await inside(dir, figure.provenance))
      validateArtworkReference(figure, provenance, assets, page.slug)
      diagnostics.push(
        `Figure ${figure.id}: provisional artwork for ${provenance.ticket}; replacement and editorial approval pending.`,
      )
    } else if (figure.kind === "retained") {
      if (figure.provenance) provenance = await readJson(await inside(dir, figure.provenance))
      diagnostics.push(
        `Figure ${figure.id}: retained approved asset; current capture provenance is pending. No new capture or review is claimed.`,
      )
    } else {
      try {
        provenance = await readJson(await inside(dir, figure.provenance))
        if (
          provenance.format !== "liquidify-template-figure" ||
          provenance.evidence !== evidence.fingerprint ||
          provenance.package !== payload.package.version
        )
          throw new Error("stale figure evidence")
        const source =
          figure.kind === "capture"
            ? examples[figure.example].sha256
            : hash(await readFile(await inside(dir, figure.source)))
        if (provenance.source !== source) throw new Error("stale production source")
        for (const size of ["assets", "mobile"])
          for (const theme of ["light", "dark"])
            if (figure[size]) {
              const definition = figure[size][theme],
                record = provenance.assets?.[`${size}/${theme}`]
              if (
                !record ||
                record.path !== definition.source ||
                record.sha256 !== hash(await readFile(await inside(dir, definition.source))) ||
                record.width !== definition.width ||
                record.height !== definition.height
              )
                throw new Error(`asset receipt mismatch: ${size}/${theme}`)
            }
      } catch (error) {
        diagnostics.push(`Figure ${figure.id}: ${evidenceDiagnostic(root, error)}`)
      }
    }
    figures[figure.id] = {
      asset: { ...resolved.assets, ...(resolved.mobile ? { mobile: resolved.mobile } : {}) },
      ...(provenance ? { provenance } : {}),
    }
  }
  for (const role of coreRoles) if (!structure.core.includes(role)) diagnostics.push(`Add the ${role} section`)
  if (!page.examples.length) diagnostics.push("Add a runnable usage example")
  const usage = page.sections.find((s) => s.role === "usage")
  if (usage && !usage.blocks.some((b) => b.kind === "example" || b.kind === "examples"))
    diagnostics.push("Usage needs a basic example")
  for (const [role, reference] of [
    ["api", "props"],
    ["customization", "tokens"],
    ["related", "related"],
  ]) {
    const section = page.sections.find((s) => s.role === role)
    if (section && !section.blocks.some((b) => b.kind === "reference" && b.reference === reference))
      diagnostics.push(`Add the generated ${reference} reference in ${role}`)
  }
  if (component.props.length && !page.props.length) diagnostics.push("Select the props to explain first")
  const figureHash = hash(JSON.stringify(figures))
  if (
    !page.review ||
    page.review.evidence !== evidence.fingerprint ||
    page.review.content !== contentHash(page) ||
    page.review.figures !== figureHash
  )
    diagnostics.push("Editorial review required: review prose, examples and figures against current evidence")
  if (page.status === "ready" && diagnostics.length)
    throw new Error(`${page.slug} template is ready but failed:\n${diagnostics.join("\n")}`)
  const bundle = seal({
    format: "liquidify-component-template",
    schemaVersion: 5,
    slug: page.slug,
    package: { name: payload.package.name, version: payload.package.version },
    page,
    linkedComponents: resolveLinkedComponents(page, component, ctx.apiTypes.components),
    contract: {
      name: component.name,
      importPath: component.importPath,
      props: page.props.map(({ name }) => {
        const prop = component.props.find((p) => p.name === name)
        return { ...compactProp(prop), displayTypes: propDisplayTypes(prop, ctx.apiTypes.components[component.slug]) }
      }),
    },
    tokens: selectedTokens,
    importCode,
    resources,
    related: prepared.research.related,
    research: prepared.research.research,
    examples,
    figures,
    facts,
    assets,
    evidence,
    diagnostics,
  })
  assertSchema(validate.bundle, bundle, `${page.slug} template bundle`)
  outputs.set(resolve(templateOutput(root), `${page.slug}.json`), Buffer.from(json(bundle)))
  return { bundle, outputs, figureHash }
}
export async function buildTemplates(root, payload, checking = false) {
  const ctx = await templateContext(root, payload),
    index = [],
    outputs = new Map()
  const inventory = await readJson(resolve(root, "docs/component-documentation/inventory.json"))
  if (
    JSON.stringify([...inventory.components].sort()) !==
    JSON.stringify(ctx.payload.components.map((c) => c.slug).sort())
  )
    throw new Error("Template inventory differs from the declared component catalog")
  for (const component of ctx.payload.components) {
    if (!(await exists(resolve(pageDirectory(root, component.slug), "template.json")))) {
      index.push({
        slug: component.slug,
        title: component.name,
        status: "not authored",
        diagnostics: ["Scaffold a template source"],
      })
      continue
    }
    const { bundle, outputs: files } = await resolveTemplate(ctx, component)
    for (const entry of files) outputs.set(...entry)
    index.push({
      slug: component.slug,
      title: component.name,
      status: bundle.page.status,
      path: `./${component.slug}.json`,
      fingerprint: bundle.fingerprint,
      diagnostics: bundle.diagnostics,
    })
  }
  for (const name of [
    "template.schema.json",
    "template-bundle.schema.json",
    "template.types.d.ts",
    "sources.schema.json",
    "sources.json",
  ])
    outputs.set(
      resolve(templateOutput(root), name),
      await readFile(resolve(root, "docs/component-documentation", name)),
    )
  outputs.set(resolve(templateOutput(root), "template.types.js"), Buffer.from("export {};\n"))
  const data = seal({
    format: "liquidify-component-template-index",
    schemaVersion: 3,
    package: { name: ctx.payload.package.name, version: ctx.payload.package.version },
    components: index,
  })
  outputs.set(resolve(templateOutput(root), "index.json"), Buffer.from(json(data)))
  if (!checking) {
    const indexPath = resolve(templateOutput(root), "index.json")
    if (await exists(indexPath)) {
      const previous = await readJson(indexPath)
      for (const record of previous.components)
        if (/^[a-z][a-z0-9-]*$/.test(record.slug)) {
          const bundlePath = resolve(templateOutput(root), `${record.slug}.json`)
          if (await exists(bundlePath)) {
            const old = await readJson(bundlePath)
            for (const item of Object.values(old.assets ?? {})) {
              const path = resolve(root, "packages/@liquidify/react", item.path)
              if (
                item.path.startsWith(`dist/documentation/templates/${record.slug}/`) &&
                !item.path.includes("..") &&
                !outputs.has(path)
              )
                await rm(path, { force: true })
            }
            if (!outputs.has(bundlePath)) await rm(bundlePath, { force: true })
          }
        }
    }
  }
  for (const [path, bytes] of outputs) {
    if (checking) {
      if (!bytes.equals(await readFile(path))) throw new Error(`Stale template output: ${path}`)
    } else {
      await mkdir(dirname(path), { recursive: true })
      await writeFile(path, bytes)
    }
  }
  return Object.fromEntries(
    [...outputs].map(([path, bytes]) => [relative(resolve(root, "packages/@liquidify/react"), path), hash(bytes)]),
  )
}
