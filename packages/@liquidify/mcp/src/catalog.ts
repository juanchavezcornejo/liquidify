import { createHash } from "node:crypto"
import { z } from "zod"
import { createDocumentation, type Documentation, documentSchema, localeSchema } from "./documents.js"

export { createDocumentation, type Documentation } from "./documents.js"

const text = z.string()
const fingerprint = text.regex(/^[a-f0-9]{64}$/)
const propBranch = z.object({
  name: text,
  type: text,
  required: z.boolean(),
  description: text,
  defaultValue: text.optional(),
})
const namedTypeReference = z.object({
  name: text,
  description: text,
  definition: text.optional(),
  nullable: z.boolean().optional(),
  fields: z.array(z.object({ name: text, type: text, optional: z.boolean(), description: text })),
})
const prop = propBranch.extend({
  declaredIn: text,
  typeReference: namedTypeReference.optional(),
  branches: z.array(propBranch).optional(),
})
const linkedComponent = z.object({
  member: text,
  usageName: text,
  relationship: z.enum(["owned", "shared"]),
  canonicalSlug: text.optional(),
  anchor: text,
  sourcePath: text,
  specPath: text.optional(),
  retiredNames: z.array(text),
  retiredSlugs: z.array(text),
  props: z.array(prop),
})
const component = z.object({
  slug: text,
  name: text,
  packageName: text,
  category: text,
  maturity: z.enum(["stable", "experimental"]),
  summary: text,
  importPath: text,
  sourcePath: text,
  specPath: text.optional(),
  docsPath: text.optional(),
  documentationStatus: z.enum(["stable", "beta", "draft", "missing"]),
  storyIds: z.array(text),
  additionalExports: z.array(text),
  anatomy: z.array(z.object({ name: text, description: text })),
  props: z.array(prop),
  linkedComponents: z.array(linkedComponent).optional(),
  documentationUrl: text.optional(),
  retiredNames: z.array(text).optional(),
  retiredSlugs: z.array(text).optional(),
  swiftUIMap: z.array(
    z.object({
      swiftUI: text,
      react: text,
      notes: text,
      relationship: z.enum(["direct", "renamed", "web-only", "extension"]),
    }),
  ),
  tokens: z.array(text),
  keyboard: z.array(z.object({ key: text, action: text })),
  variants: z.array(text),
  variantPages: z.array(
    z.object({ slug: text, variant: text, title: text, docsPath: text, documentationStatus: text }),
  ),
})
export const metadataSchema = z.object({
  schemaVersion: z.union([z.literal(2), z.literal(3)]),
  fingerprint,
  package: z.object({
    name: z.enum(["@liquidify/react", "@liquidify/glass", "@liquidify/motion", "@liquidify/tokens"]),
    version: text,
    maturity: z.enum(["stable", "experimental"]),
    summary: text,
    install: text,
    peerDependencies: z.record(text, text),
    dependencies: z.array(text),
    exports: z.array(
      z.object({ subpath: text, importPath: text, kind: text, typesPath: text.optional(), runtimePath: text }),
    ),
  }),
  artifacts: z.record(text, fingerprint),
  dependencies: z.record(text, z.object({ version: text, fingerprint })),
  symbols: z.array(z.object({ name: text, importPath: text, declaration: text, kind: z.enum(["value", "type"]) })),
  components: z.array(component),
  diagnostics: z.array(
    z.object({ severity: z.enum(["warning", "error"]), code: text, message: text, source: text.optional() }),
  ),
  guidance: z.array(z.object({ id: text, path: text, title: text, content: text })),
  examples: z.array(z.object({ id: text, language: z.literal("tsx"), source: text, code: text })),
  tokens: z.unknown(),
  evidence: z.object({ api: text, behavior: text }),
})
export type PackageMetadata = z.infer<typeof metadataSchema>
export type Catalog = readonly PackageMetadata[]
export function verifyFingerprint(value: unknown) {
  const { fingerprint, ...payload } = value as Record<string, unknown>
  if (createHash("sha256").update(JSON.stringify(payload)).digest("hex") !== fingerprint)
    throw new Error("Metadata fingerprint mismatch; rebuild the installed package")
}

export function validateCatalog(input: unknown): Catalog {
  const catalog = z.array(metadataSchema).min(1).parse(input)
  for (const item of input as unknown[]) verifyFingerprint(item)
  if (new Set(catalog.map((m) => m.package.name)).size !== catalog.length) throw new Error("Duplicate package metadata")
  for (const item of catalog)
    for (const [name, expected] of Object.entries(item.dependencies)) {
      const actual = catalog.find((m) => m.package.name === name)
      if (!actual || actual.package.version !== expected.version || actual.fingerprint !== expected.fingerprint)
        throw new Error(`Incompatible ${name}: rebuild or install the matching Liquidify package set`)
    }
  // Preserve the serialized artifact property order used by its fingerprint.
  return input as Catalog
}
const page = { offset: z.number().int().nonnegative().default(0), limit: z.number().int().min(1).max(50).default(10) }
export const toolSchemas = {
  list_components: z
    .object({ ...page, query: text.max(200).optional(), maturity: z.enum(["stable", "experimental"]).optional() })
    .strict(),
  get_component: z.object({ slug: text.min(1).max(120) }).strict(),
  get_package: z.object({ name: text.min(1).max(120), ...page }).strict(),
  get_example: z.object({ id: text.min(1).max(120) }).strict(),
  get_tokens: z.object({ ...page, query: text.max(200).optional() }).strict(),
  search_docs: z.object({ ...page, query: text.max(200).default(""), locale: localeSchema.default("en") }).strict(),
  get_doc: z.object({ id: text.min(1).max(512), locale: localeSchema.default("en") }).strict(),
}
export type ToolName = keyof typeof toolSchemas
const paginated = <T extends z.ZodType>(item: T) =>
  z.object({
    items: z.array(item),
    total: z.number().int().nonnegative(),
    nextOffset: z.number().int().nonnegative().nullable(),
  })
const provenanceSchema = z.array(z.object({ name: text, version: text, fingerprint }))
const result = <T extends z.ZodType>(data: T) =>
  z.object({ schemaVersion: z.literal(3), provenance: provenanceSchema, data })
export const resultSchemas = {
  list_components: result(
    paginated(
      component
        .pick({ slug: true, name: true, summary: true, maturity: true, importPath: true })
        .extend({ docsUrl: text.optional() }),
    ),
  ),
  get_component: result(
    component.extend({
      documentationStatus: z.enum(["stable", "beta", "draft", "missing", "available"]),
    }),
  ),
  get_package: result(
    metadataSchema.shape.package.extend({
      symbols: paginated(metadataSchema.shape.symbols.element),
      diagnostics: paginated(metadataSchema.shape.diagnostics.element),
      evidence: metadataSchema.shape.evidence,
    }),
  ),
  get_example: result(metadataSchema.shape.examples.element),
  get_tokens: result(paginated(z.object({ name: text, value: z.unknown() }))),
  search_docs: result(paginated(documentSchema.omit({ content: true }).extend({ excerpt: text }))),
  get_doc: result(documentSchema),
}
function paginate<T>(items: T[], args: { offset: number; limit: number }) {
  return {
    items: items.slice(args.offset, args.offset + args.limit),
    total: items.length,
    nextOffset: args.offset + args.limit < items.length ? args.offset + args.limit : null,
  }
}
function required<T>(item: T | undefined, label: string): T {
  if (item === undefined) throw new Error(`Unknown ${label}. Use discovery tools to find supported identifiers.`)
  return item
}
function flatten(value: unknown, prefix = ""): { name: string; value: unknown }[] {
  if (value !== null && typeof value === "object" && !Array.isArray(value))
    return Object.entries(value).flatMap(([key, v]) => flatten(v, prefix ? `${prefix}.${key}` : key))
  return [{ name: prefix, value }]
}
export function queryCatalog(catalog: Catalog, name: ToolName, input: unknown, documentation?: Documentation) {
  const provenance = catalog.map((m) => ({
    name: m.package.name,
    version: m.package.version,
    fingerprint: m.fingerprint,
  }))
  const components = catalog
    .flatMap((m) => m.components)
    .map((component) => {
      const documentationUrl = documentation?.componentUrl(component.slug)
      return documentationUrl
        ? {
            ...component,
            documentationUrl,
            documentationStatus:
              component.documentationStatus === "missing" ? ("available" as const) : component.documentationStatus,
          }
        : component
    })
  const identifiers = (component: (typeof components)[number]) => [
    component.slug,
    component.name,
    ...(component.retiredNames ?? []),
    ...(component.retiredSlugs ?? []),
    ...(component.linkedComponents ?? []).flatMap((member) => [
      member.usageName,
      ...member.retiredNames,
      ...member.retiredSlugs,
    ]),
  ]
  const documentationLink = (component: (typeof components)[number], query?: string) => {
    const matchesParent = [
      component.slug,
      component.name,
      ...(component.retiredNames ?? []),
      ...(component.retiredSlugs ?? []),
    ].some((value) => value.toLowerCase() === query?.toLowerCase())
    const member =
      !matchesParent &&
      component.linkedComponents?.find(
        (part) =>
          query &&
          [part.usageName, ...part.retiredNames, ...part.retiredSlugs].some((value) =>
            value.toLowerCase().includes(query.toLowerCase()),
          ),
      )
    const destination =
      component.documentationUrl ??
      (component.importPath === "@liquidify/react" ? undefined : `/components/${component.slug}`)
    return destination
      ? { docsUrl: `https://liquidify.dev${member ? `${destination.split("#")[0]}#${member.anchor}` : destination}` }
      : {}
  }
  const available = provenance.map((p) => p.name).join(", ")
  function requirePackage(packageName: string) {
    if (!provenance.some((p) => p.name === packageName))
      throw new Error(
        `${packageName} is unavailable. Installed packages: ${available}. Install the matching package to use this query.`,
      )
  }
  let data: unknown
  switch (name) {
    case "list_components": {
      const a = toolSchemas[name].parse(input)
      data = paginate(
        components
          .filter(
            (c) =>
              (!a.maturity || c.maturity === a.maturity) &&
              (!a.query || `${identifiers(c).join(" ")} ${c.summary}`.toLowerCase().includes(a.query.toLowerCase())),
          )
          .map((c) => ({
            slug: c.slug,
            name: c.name,
            summary: c.summary,
            maturity: c.maturity,
            importPath: c.importPath,
            ...documentationLink(c, a.query),
          })),
        a,
      )
      break
    }
    case "get_component": {
      const a = toolSchemas[name].parse(input)
      if (!components.some((c) => identifiers(c).some((id) => id.toLowerCase() === a.slug.toLowerCase())))
        requirePackage("@liquidify/react")
      const slug = a.slug === "picker-radio-group" ? "picker" : a.slug === "toggle-checkbox" ? "toggle" : a.slug
      data = required(
        components.find((c) => identifiers(c).some((value) => value.toLowerCase() === slug.toLowerCase())),
        `component: ${a.slug}`,
      )
      break
    }
    case "get_package": {
      const a = toolSchemas[name].parse(input)
      requirePackage(a.name)
      const m = required(
        catalog.find((m) => m.package.name === a.name),
        `package: ${a.name}`,
      )
      data = {
        ...m.package,
        symbols: paginate(m.symbols, a),
        diagnostics: paginate(m.diagnostics, a),
        evidence: m.evidence,
      }
      break
    }
    case "get_example": {
      const a = toolSchemas[name].parse(input)
      if (!catalog.some((m) => m.examples.length)) requirePackage("@liquidify/react")
      data = required(
        catalog.flatMap((m) => m.examples).find((e) => e.id === a.id),
        `example: ${a.id}`,
      )
      break
    }
    case "get_tokens": {
      requirePackage("@liquidify/tokens")
      const a = toolSchemas[name].parse(input)
      data = paginate(
        catalog
          .filter((m) => m.tokens)
          .flatMap((m) => flatten(m.tokens))
          .filter((t) => !a.query || t.name.toLowerCase().includes(a.query.toLowerCase())),
        a,
      )
      break
    }
    case "search_docs": {
      const a = toolSchemas[name].parse(input)
      data = paginate((documentation ?? createDocumentation(catalog)).search(a.query, a.locale), a)
      break
    }
    case "get_doc": {
      const a = toolSchemas[name].parse(input)
      data = required((documentation ?? createDocumentation(catalog)).get(a.id, a.locale), `document: ${a.id}`)
      break
    }
    default:
      throw new Error(`Unknown tool: ${name}`)
  }
  return resultSchemas[name].parse({ schemaVersion: 3, provenance, data })
}
