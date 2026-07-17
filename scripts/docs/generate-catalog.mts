#!/usr/bin/env node

import { createHash } from "node:crypto"
import { mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises"
import { dirname, relative, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import ts from "typescript"
import {
  PACKAGE_MATURITY,
  SPEC_ONLY_EXCLUSIONS,
  VARIANT_DOC_EXCEPTIONS,
} from "../../apps/site/lib/catalog/metadata"
import {
  CATALOG_SCHEMA_VERSION,
  type CatalogComponent,
  type CatalogDiagnostic,
  type CatalogExport,
  type CatalogExportKind,
  type CatalogPackage,
  type CatalogPart,
  type CatalogProp,
  type CatalogSearchRecord,
  type CatalogVariantPage,
  type ComponentCatalog,
  type DocumentationStatus,
  type KeyboardEntry,
  type SwiftUIMapEntry,
} from "../../apps/site/lib/catalog/types"

const scriptDirectory = dirname(fileURLToPath(import.meta.url))
const repositoryRoot = resolve(scriptDirectory, "../..")
const generatedDirectory = resolve(repositoryRoot, "apps/site/.generated")
const reactSourceDirectory = resolve(repositoryRoot, "packages/@liquidify/react/src")
const componentSourceDirectory = resolve(repositoryRoot, "apps/site/content/component-source")

const packageDirectories = [
  "packages/@liquidify/glass",
  "packages/@liquidify/motion",
  "packages/@liquidify/react",
  "packages/@liquidify/tokens",
] as const

interface PackageJson {
  readonly name: `@liquidify/${string}`
  readonly version: string
  readonly description?: string
  readonly dependencies?: Readonly<Record<string, string>>
  readonly peerDependencies?: Readonly<Record<string, string>>
  readonly exports: Readonly<Record<string, string | Readonly<Record<string, string>>>>
}

interface DocumentationMetadata {
  readonly slug: string
  readonly title: string
  readonly status: DocumentationStatus
  readonly path: string
}

interface StoryMetadata {
  readonly category: string
  readonly ids: readonly string[]
}

function toPosix(value: string): string {
  return value.replaceAll("\\", "/")
}

function repositoryPath(value: string): string {
  return toPosix(relative(repositoryRoot, value))
}

function compareText(left: string, right: string): number {
  return left.localeCompare(right, "en")
}

function uniqueSorted(values: Iterable<string>): string[] {
  return [...new Set(values)].sort(compareText)
}

function stableJson(value: unknown): string {
  return `${JSON.stringify(value, null, 2)}\n`
}

async function readUtf8(path: string): Promise<string> {
  return readFile(path, "utf8")
}

async function pathExists(path: string): Promise<boolean> {
  try {
    await readFile(path)
    return true
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code
    if (code === "ENOENT" || code === "EISDIR") return false
    throw error
  }
}

function exportTarget(
  target: string | Readonly<Record<string, string>>,
): { readonly runtimePath: string; readonly typesPath?: string } {
  if (typeof target === "string") return { runtimePath: target }
  const runtimePath = target.import ?? target.default ?? target.require
  if (runtimePath === undefined) {
    throw new Error(`Package export has no import, default, or require target: ${JSON.stringify(target)}`)
  }
  return { runtimePath, ...(target.types === undefined ? {} : { typesPath: target.types }) }
}

function exportKind(packageName: string, subpath: string, runtimePath: string): CatalogExportKind {
  if (subpath === ".") return "root"
  if (subpath.endsWith(".css") || runtimePath.endsWith(".css")) return "stylesheet"
  if (subpath.endsWith(".json") || runtimePath.endsWith(".json")) return "data"
  if (packageName === "@liquidify/react" && runtimePath.includes("/entries/")) return "component"
  return "utility"
}

function packageExports(packageJson: PackageJson): CatalogExport[] {
  return Object.entries(packageJson.exports)
    .map(([subpath, rawTarget]) => {
      const target = exportTarget(rawTarget)
      const importPath = subpath === "." ? packageJson.name : `${packageJson.name}/${subpath.replace(/^\.\//, "")}`
      return {
        subpath,
        importPath,
        kind: exportKind(packageJson.name, subpath, target.runtimePath),
        ...(target.typesPath === undefined ? {} : { typesPath: target.typesPath }),
        runtimePath: target.runtimePath,
      } satisfies CatalogExport
    })
    .sort((left, right) => compareText(left.subpath, right.subpath))
}

async function buildPackages(): Promise<CatalogPackage[]> {
  const packages = await Promise.all(
    packageDirectories.map(async (directory) => {
      const jsonPath = resolve(repositoryRoot, directory, "package.json")
      const packageJson = JSON.parse(await readUtf8(jsonPath)) as PackageJson
      return {
        name: packageJson.name,
        version: packageJson.version,
        maturity: PACKAGE_MATURITY[packageJson.name] ?? "experimental",
        summary: packageJson.description?.trim() ?? "",
        install: `pnpm add ${packageJson.name}`,
        peerDependencies: Object.fromEntries(
          Object.entries(packageJson.peerDependencies ?? {}).sort(([left], [right]) => compareText(left, right)),
        ),
        dependencies: uniqueSorted(Object.keys(packageJson.dependencies ?? {})),
        exports: packageExports(packageJson),
      } satisfies CatalogPackage
    }),
  )
  return packages.sort((left, right) => compareText(left.name, right.name))
}

function parseFrontmatter(markdown: string): Readonly<Record<string, string>> {
  const match = markdown.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/)
  if (match === null) return {}
  return Object.fromEntries(
    match[1]
      .split(/\r?\n/u)
      .map((line) => line.match(/^([A-Za-z][\w-]*):\s*(.*?)\s*$/u))
      .filter((entry): entry is RegExpMatchArray => entry !== null)
      .map((entry) => [entry[1], entry[2].replace(/^['"]|['"]$/gu, "")]),
  )
}

function normalizeDocumentationStatus(value: string | undefined): DocumentationStatus {
  if (value === "stable" || value === "beta" || value === "draft") return value
  return "missing"
}

async function readDocumentation(): Promise<Map<string, DocumentationMetadata>> {
  const entries = await readdir(componentSourceDirectory, { withFileTypes: true })
  const metadata = await Promise.all(
    entries
      .filter((entry) => entry.isFile() && entry.name.endsWith(".md") && !entry.name.startsWith("_"))
      .map(async (entry) => {
        const path = resolve(componentSourceDirectory, entry.name)
        const frontmatter = parseFrontmatter(await readUtf8(path))
        const slug = entry.name.replace(/\.md$/u, "")
        return {
          slug,
          title: frontmatter.title ?? slug,
          status: normalizeDocumentationStatus(frontmatter.status),
          path: repositoryPath(path),
        } satisfies DocumentationMetadata
      }),
  )
  return new Map(metadata.map((entry) => [entry.slug, entry]))
}

function stripMarkdown(value: string): string {
  return value
    .replace(/<!--([\s\S]*?)-->/gu, " ")
    .replace(/!\[([^\]]*)\]\([^)]*\)/gu, "$1")
    .replace(/\[([^\]]+)\]\([^)]*\)/gu, "$1")
    .replace(/[`*_~]/gu, "")
    .replace(/<[^>]+>/gu, " ")
    .replace(/\s+/gu, " ")
    .trim()
}

function section(markdown: string, heading: RegExp): string {
  const lines = markdown.split(/\r?\n/u)
  const start = lines.findIndex((line) => heading.test(line.trim()))
  if (start < 0) return ""
  const level = lines[start].match(/^#+/u)?.[0].length ?? 2
  let end = lines.length
  for (let index = start + 1; index < lines.length; index += 1) {
    const nextLevel = lines[index].match(/^(#+)\s/u)?.[1].length
    if (nextLevel !== undefined && nextLevel <= level) {
      end = index
      break
    }
  }
  return lines.slice(start + 1, end).join("\n").trim()
}

function firstParagraph(markdown: string): string {
  const withoutComments = markdown.replace(/<!--([\s\S]*?)-->/gu, "")
  return withoutComments
    .split(/\r?\n\s*\r?\n/gu)
    .map(stripMarkdown)
    .find((paragraph) => paragraph.length > 0 && !paragraph.startsWith("#")) ?? ""
}

function componentSummary(spec: string): string {
  const paragraph = firstParagraph(section(spec, /^##\s+Purpose\s*$/iu)) || firstParagraph(spec)
  const sentence = paragraph.match(/^.+?[.!?](?=\s|$)/u)?.[0] ?? paragraph
  if (sentence.length <= 360) return sentence
  const shortened = sentence.slice(0, 357).replace(/\s+\S*$/u, "")
  return `${shortened}…`
}

function anatomyFromSpec(spec: string): CatalogPart[] {
  const content = section(spec, /^##\s+Anatomy\s*$/iu)
  const parts: CatalogPart[] = []
  for (const line of content.split(/\r?\n/u)) {
    const match = line.match(/^\s*[-*]\s+(.+)$/u)
    if (match === null) continue
    const description = stripMarkdown(match[1])
    if (description.length === 0) continue
    const divider = description.search(/\s(?:—|–|:)\s/u)
    const rawName = divider < 0 ? description : description.slice(0, divider)
    parts.push({ name: rawName.slice(0, 80), description })
  }
  return parts
}

function splitTableRow(line: string): string[] {
  const escapedPipe = "\u0000"
  return line
    .trim()
    .replace(/^\||\|$/gu, "")
    .replace(/\\\|/gu, escapedPipe)
    .split("|")
    .map((cell) => cell.replaceAll(escapedPipe, "|").trim())
}

function firstMarkdownTable(markdown: string): string[][] {
  const lines = markdown.split(/\r?\n/u)
  for (let index = 0; index < lines.length - 1; index += 1) {
    if (!lines[index].trim().startsWith("|")) continue
    if (!/^\s*\|?(?:\s*:?-+:?\s*\|)+\s*$/u.test(lines[index + 1])) continue
    const rows = [splitTableRow(lines[index])]
    for (let row = index + 2; row < lines.length && lines[row].trim().startsWith("|"); row += 1) {
      rows.push(splitTableRow(lines[row]))
    }
    return rows
  }
  return []
}

function swiftUIRelationship(swiftUI: string, react: string, notes: string): SwiftUIMapEntry["relationship"] {
  const combined = `${swiftUI} ${notes}`.toLowerCase()
  if (combined.includes("no swiftui analogue") || combined.includes("web-only")) return "web-only"
  if (combined.includes("liquidify extension") || combined.includes("extension")) return "extension"
  if (combined.includes("renamed") || combined.includes("web convention")) return "renamed"
  if (stripMarkdown(swiftUI).toLowerCase() !== stripMarkdown(react).toLowerCase() && combined.includes("collapse")) {
    return "renamed"
  }
  return "direct"
}

function swiftUIMapFromSpec(spec: string): SwiftUIMapEntry[] {
  const mapSection = section(spec, /^#{2,4}\s+SwiftUI\s*(?:→|->|to)\s*React\s+prop\s+map\s*$/iu)
  const table = firstMarkdownTable(mapSection)
  if (table.length < 2) return []
  return table.slice(1).flatMap((row) => {
    if (row.length < 2) return []
    const swiftUI = row[0].trim()
    const react = row[1].trim()
    const notes = row.slice(2).join(" | ").trim()
    return [{ swiftUI, react, notes, relationship: swiftUIRelationship(swiftUI, react, notes) }]
  })
}

function tokensFromSpec(spec: string): string[] {
  const content = section(spec, /^##\s+Tokens\s*$/iu)
  return uniqueSorted(content.match(/--lq-[a-z0-9-]+/giu) ?? [])
}

function keyboardFromSpec(spec: string): KeyboardEntry[] {
  const interaction = section(spec, /^##\s+Interaction\s*$/iu)
  const lines = interaction.split(/\r?\n/u)
  const start = lines.findIndex((line) => /^\s*[-*]\s+(?:\*\*)?Keyboard\b/iu.test(line))
  if (start < 0) return []
  const selected: string[] = []
  for (let index = start; index < lines.length; index += 1) {
    if (index > start && /^\s*[-*]\s+/u.test(lines[index])) break
    if (index > start && /^\s*#/u.test(lines[index])) break
    selected.push(lines[index])
  }
  const action = stripMarkdown(selected.join(" ").replace(/^\s*[-*]\s+/u, "").replace(/^Keyboard(?:\s+map(?:\s+summary)?)?\s*:?\s*/iu, ""))
  return action.length === 0 ? [] : [{ key: "Keyboard", action }]
}

function storybookSlug(value: string): string {
  return value
    .replace(/([a-z0-9])([A-Z])/gu, "$1-$2")
    .replace(/[^A-Za-z0-9]+/gu, "-")
    .replace(/^-|-$/gu, "")
    .toLowerCase()
}

async function storyMetadata(path: string): Promise<StoryMetadata> {
  if (!(await pathExists(path))) return { category: "uncategorized", ids: [] }
  const source = await readUtf8(path)
  const title = source.match(/\btitle\s*:\s*["']([^"']+)["']/u)?.[1]
  if (title === undefined) return { category: "uncategorized", ids: [] }
  const exports = [...source.matchAll(/^export\s+const\s+([A-Za-z_$][\w$]*)\s*:/gmu)].map((match) => match[1])
  const prefix = storybookSlug(title)
  return {
    category: storybookSlug(title.split("/")[0]),
    ids: uniqueSorted(exports.map((name) => `${prefix}--${storybookSlug(name)}`)),
  }
}

function createReactProgram(): { readonly checker: ts.TypeChecker; readonly program: ts.Program } {
  const configPath = ts.findConfigFile(resolve(repositoryRoot, "packages/@liquidify/react"), ts.sys.fileExists, "tsconfig.json")
  if (configPath === undefined) throw new Error("Could not find @liquidify/react/tsconfig.json")
  const config = ts.readConfigFile(configPath, ts.sys.readFile)
  if (config.error !== undefined) throw new Error(ts.flattenDiagnosticMessageText(config.error.messageText, "\n"))
  const parsed = ts.parseJsonConfigFileContent(config.config, ts.sys, dirname(configPath), undefined, configPath)
  const program = ts.createProgram({ rootNames: parsed.fileNames, options: parsed.options })
  return { checker: program.getTypeChecker(), program }
}

function resolvedSymbol(checker: ts.TypeChecker, symbol: ts.Symbol): ts.Symbol {
  return (symbol.flags & ts.SymbolFlags.Alias) === 0 ? symbol : checker.getAliasedSymbol(symbol)
}

function moduleExports(checker: ts.TypeChecker, sourceFile: ts.SourceFile): readonly ts.Symbol[] {
  const moduleSymbol = checker.getSymbolAtLocation(sourceFile)
  return moduleSymbol === undefined ? [] : checker.getExportsOfModule(moduleSymbol)
}

function symbolDescription(symbol: ts.Symbol, checker: ts.TypeChecker): string {
  return ts.displayPartsToString(symbol.getDocumentationComment(checker)).replace(/\s+/gu, " ").trim()
}

function defaultValue(symbol: ts.Symbol): string | undefined {
  const value = symbol
    .getJsDocTags()
    .find((tag) => tag.name === "default" || tag.name === "defaultValue")
    ?.text?.map((part) => part.text).join("")
    .trim()
  return value === undefined || value.length === 0 ? undefined : value
}

function propsForSymbol(checker: ts.TypeChecker, symbol: ts.Symbol | undefined): CatalogProp[] {
  if (symbol === undefined) return []
  const target = resolvedSymbol(checker, symbol)
  const declaration = target.declarations?.[0]
  if (declaration === undefined) return []
  const propsType = checker.getDeclaredTypeOfSymbol(target)
  return checker
    .getPropertiesOfType(propsType)
    .flatMap((prop) => {
      const liquidifyDeclaration = prop.declarations?.find((candidate) =>
        toPosix(candidate.getSourceFile().fileName).includes("/packages/@liquidify/"),
      )
      if (liquidifyDeclaration === undefined) return []
      const type = checker.getTypeOfSymbolAtLocation(prop, liquidifyDeclaration)
      const typeText = checker.typeToString(
        type,
        liquidifyDeclaration,
        ts.TypeFormatFlags.NoTruncation | ts.TypeFormatFlags.UseAliasDefinedOutsideCurrentScope,
      )
      const fallbackDescription = symbolDescription(resolvedSymbol(checker, prop), checker)
      return [{
        name: prop.getName(),
        type: typeText,
        required: (prop.flags & ts.SymbolFlags.Optional) === 0,
        description: fallbackDescription,
        ...(() => {
          const value = defaultValue(prop)
          return value === undefined ? {} : { defaultValue: value }
        })(),
        declaredIn: repositoryPath(liquidifyDeclaration.getSourceFile().fileName),
      } satisfies CatalogProp]
    })
    .sort((left, right) => compareText(left.name, right.name))
}

function stringLiterals(type: ts.Type): string[] {
  if (type.isUnion()) return uniqueSorted(type.types.flatMap(stringLiterals))
  return (type.flags & ts.TypeFlags.StringLiteral) === 0 ? [] : [(type as ts.StringLiteralType).value]
}

function literalValuesForProp(
  checker: ts.TypeChecker,
  symbol: ts.Symbol | undefined,
  propName: string,
): string[] {
  if (symbol === undefined) return []
  const target = resolvedSymbol(checker, symbol)
  const propsType = checker.getDeclaredTypeOfSymbol(target)
  const property = checker.getPropertyOfType(propsType, propName)
  const declaration = property?.declarations?.[0]
  if (property === undefined || declaration === undefined) return []
  return stringLiterals(checker.getTypeOfSymbolAtLocation(property, declaration))
}

function pascalCase(slug: string): string {
  return slug.split("-").map((part) => `${part.charAt(0).toUpperCase()}${part.slice(1)}`).join("")
}

function variantPagesFor(
  parentSlug: string,
  docs: ReadonlyMap<string, DocumentationMetadata>,
): CatalogVariantPage[] {
  return VARIANT_DOC_EXCEPTIONS.flatMap((exception) => {
    if (exception.parentSlug !== parentSlug) return []
    const doc = docs.get(exception.docSlug)
    if (doc === undefined) return []
    return [{
      slug: exception.docSlug,
      variant: exception.variant,
      title: doc.title,
      docsPath: doc.path,
      documentationStatus: doc.status,
    } satisfies CatalogVariantPage]
  }).sort((left, right) => compareText(left.slug, right.slug))
}

async function buildComponents(
  packages: readonly CatalogPackage[],
  docs: ReadonlyMap<string, DocumentationMetadata>,
  diagnostics: CatalogDiagnostic[],
): Promise<CatalogComponent[]> {
  const reactPackage = packages.find((item) => item.name === "@liquidify/react")
  if (reactPackage === undefined) throw new Error("@liquidify/react was not found in the package catalog")
  const { checker, program } = createReactProgram()
  const components: CatalogComponent[] = []

  for (const entry of reactPackage.exports.filter((item) => item.kind === "component")) {
    const slug = entry.subpath.replace(/^\.\//u, "")
    const specPath = resolve(reactSourceDirectory, "components", slug, "spec.md")
    const componentSourcePath = resolve(reactSourceDirectory, "components", slug, `${slug}.tsx`)
    const entrySourcePath = resolve(reactSourceDirectory, "entries", `${slug}.ts`)
    const storyPath = resolve(reactSourceDirectory, "components", slug, `${slug}.stories.tsx`)

    if (!(await pathExists(specPath))) {
      // Public primitives such as Icon are inventoried as package exports but
      // deliberately remain outside the spec-backed component catalog.
      diagnostics.push({
        severity: "warning",
        code: "export-without-component-spec",
        message: `${entry.importPath} is public but is not a spec-backed catalog component.`,
        source: repositoryPath(entrySourcePath),
      })
      continue
    }
    if (!(await pathExists(componentSourcePath))) {
      diagnostics.push({
        severity: "error",
        code: "missing-component-source",
        message: `${entry.importPath} has a spec but no component source.`,
        source: repositoryPath(componentSourcePath),
      })
      continue
    }

    const spec = await readUtf8(specPath)
    const sourceFile = program.getSourceFile(entrySourcePath)
    if (sourceFile === undefined) {
      diagnostics.push({
        severity: "error",
        code: "entry-not-in-typescript-program",
        message: `${entry.importPath} entry is absent from the TypeScript program.`,
        source: repositoryPath(entrySourcePath),
      })
      continue
    }
    const exportedSymbols = moduleExports(checker, sourceFile)
    const name = pascalCase(slug)
    const propsName = `${name}Props`
    const propsSymbol = exportedSymbols.find((symbol) => symbol.getName() === propsName)
    const props = propsForSymbol(checker, propsSymbol)
    const story = await storyMetadata(storyPath)
    const documentation = docs.get(slug)
    const swiftUIMap = swiftUIMapFromSpec(spec)

    if (propsSymbol === undefined) {
      diagnostics.push({
        severity: "error",
        code: "missing-props-export",
        message: `${entry.importPath} does not export ${propsName}.`,
        source: repositoryPath(entrySourcePath),
      })
    }
    if (story.ids.length === 0) {
      diagnostics.push({
        severity: "error",
        code: "missing-public-story",
        message: `${entry.importPath} has no discoverable public Storybook story.`,
        source: repositoryPath(storyPath),
      })
    }
    if (swiftUIMap.length === 0) {
      diagnostics.push({
        severity: "error",
        code: "missing-swiftui-map",
        message: `${entry.importPath} has no parseable SwiftUI to React prop map.`,
        source: repositoryPath(specPath),
      })
    }
    if (documentation === undefined) {
      diagnostics.push({
        severity: "warning",
        code: "missing-documentation-page",
        message: `${entry.importPath} has no legacy documentation page.`,
      })
    }

    components.push({
      slug,
      name,
      packageName: "@liquidify/react",
      category: story.category,
      maturity: documentation?.status === "stable" ? "stable" : "experimental",
      summary: componentSummary(spec),
      importPath: entry.importPath,
      sourcePath: repositoryPath(componentSourcePath),
      specPath: repositoryPath(specPath),
      ...(documentation === undefined ? {} : { docsPath: documentation.path }),
      documentationStatus: documentation?.status ?? "missing",
      storyIds: story.ids,
      additionalExports: exportedSymbols
        .map((symbol) => symbol.getName())
        .filter((exportName) => exportName !== name && exportName !== propsName && exportName !== "default")
        .sort(compareText),
      anatomy: anatomyFromSpec(spec),
      props,
      swiftUIMap,
      tokens: tokensFromSpec(spec),
      keyboard: keyboardFromSpec(spec),
      variants: literalValuesForProp(checker, propsSymbol, "variant"),
      variantPages: variantPagesFor(slug, docs),
    })
  }

  const exportedSlugs = new Set(components.map((component) => component.slug))
  const componentDirectory = resolve(reactSourceDirectory, "components")
  for (const entry of await readdir(componentDirectory, { withFileTypes: true })) {
    if (!entry.isDirectory() || exportedSlugs.has(entry.name)) continue
    const specPath = resolve(componentDirectory, entry.name, "spec.md")
    if (!(await pathExists(specPath))) continue
    if (SPEC_ONLY_EXCLUSIONS[entry.name] === undefined) {
      diagnostics.push({
        severity: "error",
        code: "spec-without-export",
        message: `${entry.name} has a component spec but no public component export.`,
        source: repositoryPath(specPath),
      })
    }
  }

  return components.sort((left, right) => compareText(left.slug, right.slug))
}

function searchRecords(components: readonly CatalogComponent[]): CatalogSearchRecord[] {
  return components.map((component) => ({
    id: `component:${component.slug}`,
    url: `/docs/components/${component.slug}`,
    title: component.name,
    description: component.summary,
    content: uniqueSorted([
      ...component.props.map((prop) => prop.name),
      ...component.variants,
      ...component.tokens,
      ...component.swiftUIMap.flatMap((entry) => [stripMarkdown(entry.swiftUI), stripMarkdown(entry.react)]),
    ]).join(" "),
    tags: uniqueSorted([component.category, component.maturity, component.packageName, ...component.variants]),
    maturity: component.maturity,
  })).sort((left, right) => compareText(left.id, right.id))
}

function llmsCatalog(catalog: ComponentCatalog): string {
  const lines = [
    "# Liquidify generated catalog",
    "",
    "This file is generated from public package exports, TypeScript APIs, component specs, Storybook stories, and documentation status.",
    "",
    "## Packages",
    "",
    ...catalog.packages.map((item) => `- ${item.name} ${item.version}: ${item.summary}`),
    "",
    "## Components",
    "",
    ...catalog.components.map(
      (item) => `- [${item.name}](/docs/components/${item.slug}) (${item.maturity}, ${item.importPath}): ${item.summary}`,
    ),
    "",
  ]
  return lines.join("\n")
}

async function writeGeneratedArtifacts(catalog: ComponentCatalog): Promise<void> {
  await rm(generatedDirectory, { force: true, recursive: true })
  await mkdir(resolve(generatedDirectory, "components"), { recursive: true })

  const catalogJson = stableJson(catalog)
  const records = searchRecords(catalog.components)
  await Promise.all([
    writeFile(resolve(generatedDirectory, "catalog.json"), catalogJson),
    writeFile(
      resolve(generatedDirectory, "catalog.ts"),
      `/* This file is generated by scripts/docs/generate-catalog.mts. Do not edit. */\n` +
        `import type { ComponentCatalog } from "../lib/catalog/types"\n\n` +
        `export const catalog = ${JSON.stringify(catalog, null, 2)} as const satisfies ComponentCatalog\n\n` +
        `export default catalog\n`,
    ),
    writeFile(resolve(generatedDirectory, "search-records.json"), stableJson(records)),
    writeFile(resolve(generatedDirectory, "llms-catalog.md"), llmsCatalog(catalog)),
    ...catalog.components.map((component) =>
      writeFile(resolve(generatedDirectory, "components", `${component.slug}.json`), stableJson(component)),
    ),
  ])

  const files = [
    "catalog.json",
    "catalog.ts",
    "llms-catalog.md",
    "search-records.json",
    ...catalog.components.map((component) => `components/${component.slug}.json`),
  ].sort(compareText)
  const hashes = Object.fromEntries(
    await Promise.all(files.map(async (file) => [file, createHash("sha256").update(await readUtf8(resolve(generatedDirectory, file))).digest("hex")])),
  )
  await writeFile(
    resolve(generatedDirectory, "manifest.json"),
    stableJson({ schemaVersion: CATALOG_SCHEMA_VERSION, files: hashes }),
  )
}

async function main(): Promise<void> {
  const diagnostics: CatalogDiagnostic[] = []
  const packages = await buildPackages()
  const documentation = await readDocumentation()
  const components = await buildComponents(packages, documentation, diagnostics)
  diagnostics.sort((left, right) =>
    compareText(`${left.severity}:${left.code}:${left.source ?? ""}`, `${right.severity}:${right.code}:${right.source ?? ""}`),
  )
  const catalog: ComponentCatalog = {
    schemaVersion: CATALOG_SCHEMA_VERSION,
    packages,
    components,
    diagnostics,
  }
  await writeGeneratedArtifacts(catalog)

  const stable = components.filter((component) => component.maturity === "stable").length
  const experimental = components.length - stable
  const errors = diagnostics.filter((diagnostic) => diagnostic.severity === "error")
  process.stdout.write(
    `Generated ${packages.length} packages and ${components.length} components (${stable} stable, ${experimental} experimental).\n`,
  )
  for (const diagnostic of diagnostics) {
    process.stdout.write(`${diagnostic.severity.toUpperCase()} ${diagnostic.code}: ${diagnostic.message}\n`)
  }
  if (errors.length > 0) process.exitCode = 1
}

await main()
