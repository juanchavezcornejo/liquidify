#!/usr/bin/env node

import { createHash } from "node:crypto"
import { mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises"
import { dirname, relative, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import ts from "typescript-classic"
import { declaredTokenNames, tokensFromSpec } from "./token-references.mjs"
import { propsForSymbol } from "./catalog-props.mts"
import { componentFamilies, componentAnchor, type ComponentFamily } from "./component-families.mjs"
import { buildDocumentationValidation } from "../documentation/build-validation.mjs"
import { buildTemplates } from "../documentation/template/build.mjs"
import { buildComponentDocumentation } from "../documentation/build.mjs"
import { PACKAGE_MATURITY, SPEC_ONLY_EXCLUSIONS, VARIANT_DOC_EXCEPTIONS } from "./policy"
import {
  CATALOG_SCHEMA_VERSION,
  type CatalogComponent,
  type CatalogDiagnostic,
  type CatalogExport,
  type CatalogExportKind,
  type CatalogPackage,
  type CatalogPart,
  type CatalogSearchRecord,
  type CatalogVariantPage,
  type ComponentCatalog,
  type DocumentationStatus,
  type KeyboardEntry,
  type SwiftUIMapEntry,
} from "./types"

const scriptDirectory = dirname(fileURLToPath(import.meta.url))
const liquidifyRoot = resolve(scriptDirectory, "../..")
const reactSourceDirectory = resolve(liquidifyRoot, "packages/@liquidify/react/src")
const selected = process.argv[2]
if (!["react", "glass", "motion", "tokens"].includes(selected)) throw new Error("Expected package name")
const packageRoot = resolve(liquidifyRoot, "packages/@liquidify", selected)
const checking = process.argv.includes("--check")
const apiTypeEvidence: Record<string, Record<string, string[]>> = {}
const declaredTokens = declaredTokenNames(await Promise.all([
  resolve(reactSourceDirectory, "styles.css"),
  resolve(liquidifyRoot, "packages/@liquidify/glass/src/glass.css"),
  resolve(liquidifyRoot, "packages/@liquidify/tokens/build/web/ios/variables.css"),
].map(path => readFile(path, "utf8"))))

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
  return toPosix(relative(liquidifyRoot, value))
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

function exportTarget(target: string | Readonly<Record<string, string>>): {
  readonly runtimePath: string
  readonly typesPath?: string
} {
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
      const jsonPath = resolve(liquidifyRoot, directory, "package.json")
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
  return new Map()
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
  return lines
    .slice(start + 1, end)
    .join("\n")
    .trim()
}

function firstParagraph(markdown: string): string {
  const withoutComments = markdown.replace(/<!--([\s\S]*?)-->/gu, "")
  return (
    withoutComments
      .split(/\r?\n\s*\r?\n/gu)
      .map(stripMarkdown)
      .find((paragraph) => paragraph.length > 0 && !paragraph.startsWith("#")) ?? ""
  )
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
  const action = stripMarkdown(
    selected
      .join(" ")
      .replace(/^\s*[-*]\s+/u, "")
      .replace(/^Keyboard(?:\s+map(?:\s+summary)?)?\s*:?\s*/iu, ""),
  )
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
  const rootNames = Object.values(
    JSON.parse(ts.sys.readFile(resolve(liquidifyRoot, "packages/@liquidify/react/package.json"))!).exports,
  ).flatMap((entry: any) => (entry.types ? [resolve(liquidifyRoot, "packages/@liquidify/react", entry.types)] : []))
  const program = ts.createProgram({
    rootNames,
    options: {
      types: [],
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.NodeNext,
      moduleResolution: ts.ModuleResolutionKind.NodeNext,
      strict: true,
      skipLibCheck: true,
      jsx: ts.JsxEmit.ReactJSX,
    },
  })
  return { checker: program.getTypeChecker(), program }
}

function linkedComponentsFor(checker: ts.TypeChecker, symbol: ts.Symbol | undefined, family: ComponentFamily | undefined) {
  if (!symbol) return []
  const target = resolvedSymbol(checker, symbol)
  const declaration = target.declarations?.[0]
  if (!declaration) return []
  const type = checker.getTypeOfSymbolAtLocation(target, declaration)
  const members = checker.getPropertiesOfType(type).filter(member => {
    const location = member.declarations?.[0] ?? declaration
    return checker.getSignaturesOfType(checker.getTypeOfSymbolAtLocation(member, location), ts.SignatureKind.Call).length
  })
  if (JSON.stringify(members.map(m => m.name).sort()) !== JSON.stringify((family?.members ?? []).map(m => m.member).sort()))
    throw new Error(`Compound ownership registry mismatch: ${symbol.name}`)
  return (family?.members ?? []).map(member => ({
    ...member,
    usageName: `${family!.name}.${member.member}`,
    anchor: componentAnchor(`${family!.name}.${member.member}`),

    props: propsForSymbol(checker, members.find(m => m.name === member.member), repositoryPath, apiTypeEvidence[`${family!.slug}.${member.member}`] = {}),
  }))
}

function resolvedSymbol(checker: ts.TypeChecker, symbol: ts.Symbol): ts.Symbol {
  return (symbol.flags & ts.SymbolFlags.Alias) === 0 ? symbol : checker.getAliasedSymbol(symbol)
}

function moduleExports(checker: ts.TypeChecker, sourceFile: ts.SourceFile): readonly ts.Symbol[] {
  const moduleSymbol = checker.getSymbolAtLocation(sourceFile)
  return moduleSymbol === undefined ? [] : checker.getExportsOfModule(moduleSymbol)
}

function stringLiterals(type: ts.Type): string[] {
  if (type.isUnion()) return uniqueSorted(type.types.flatMap(stringLiterals))
  return (type.flags & ts.TypeFlags.StringLiteral) === 0 ? [] : [(type as ts.StringLiteralType).value]
}

function literalValuesForProp(checker: ts.TypeChecker, symbol: ts.Symbol | undefined, propName: string): string[] {
  if (symbol === undefined) return []
  const target = resolvedSymbol(checker, symbol)
  const propsType = checker.getDeclaredTypeOfSymbol(target)
  const property = checker.getPropertyOfType(propsType, propName)
  const declaration = property?.declarations?.[0]
  if (property === undefined || declaration === undefined) return []
  return stringLiterals(checker.getTypeOfSymbolAtLocation(property, declaration))
}

function pascalCase(slug: string): string {
  return slug
    .split("-")
    .map((part) => `${part.charAt(0).toUpperCase()}${part.slice(1)}`)
    .join("")
}

function variantPagesFor(parentSlug: string, docs: ReadonlyMap<string, DocumentationMetadata>): CatalogVariantPage[] {
  return VARIANT_DOC_EXCEPTIONS.flatMap((exception) => {
    if (exception.parentSlug !== parentSlug) return []
    const doc = docs.get(exception.docSlug)
    if (doc === undefined) return []
    return [
      {
        slug: exception.docSlug,
        variant: exception.variant,
        title: doc.title,
        docsPath: doc.path,
        documentationStatus: doc.status,
      } satisfies CatalogVariantPage,
    ]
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
  const hasTemplate = (slug: string) => reactPackage.exports.some(entry =>
    entry.subpath === `./documentation/${slug}.json` &&
    entry.runtimePath === `./dist/documentation/templates/${slug}.json`,
  )
  const components: CatalogComponent[] = []

  for (const entry of reactPackage.exports.filter((item) => item.kind === "component")) {
    const slug = entry.subpath.replace(/^\.\//u, "")
    const specPath = resolve(reactSourceDirectory, "components", slug, "spec.md")
    const nestedSourcePath = resolve(reactSourceDirectory, "components", slug, `${slug}.tsx`)
    const componentSourcePath = (await pathExists(nestedSourcePath))
      ? nestedSourcePath
      : resolve(reactSourceDirectory, `${slug}.tsx`)
    const entrySourcePath = resolve(liquidifyRoot, "packages/@liquidify/react", entry.typesPath!)
    const nestedStoryPath = resolve(reactSourceDirectory, "components", slug, `${slug}.stories.tsx`)
    const storyPath = (await pathExists(nestedStoryPath))
      ? nestedStoryPath
      : resolve(reactSourceDirectory, `${slug}.stories.tsx`)

    const hasSpec = await pathExists(specPath)
    if (!hasSpec)
      diagnostics.push({
        severity: "warning",
        code: "export-without-component-spec",
        message: `${entry.importPath} has no component specification.`,
        source: repositoryPath(entrySourcePath),
      })
    const spec = hasSpec ? await readUtf8(specPath) : ""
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
    const componentSymbol = exportedSymbols.find((symbol) => symbol.getName() === name)
    const props = propsForSymbol(checker, componentSymbol, repositoryPath, apiTypeEvidence[slug] = {})
    const family = componentFamilies.find(f => f.packageName === "@liquidify/react" && f.slug === slug)
    const linkedComponents = linkedComponentsFor(checker, componentSymbol, family)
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
        severity: "warning",
        code: "missing-public-story",
        message: `${entry.importPath} has no discoverable public Storybook story.`,
        source: repositoryPath(storyPath),
      })
    }
    if (swiftUIMap.length === 0) {
      diagnostics.push({
        severity: "warning",
        code: "missing-swiftui-map",
        message: `${entry.importPath} has no parseable SwiftUI to React prop map.`,
        source: repositoryPath(specPath),
      })
    }
    if (documentation === undefined && !hasTemplate(slug)) {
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
      maturity: "experimental",
      summary: componentSummary(spec),
      importPath: entry.importPath,
      sourcePath: repositoryPath(componentSourcePath),
      ...(hasSpec ? { specPath: repositoryPath(specPath) } : {}),
      ...(documentation === undefined ? {} : { docsPath: documentation.path }),
      documentationStatus: documentation?.status ?? "missing",
      storyIds: story.ids,
      additionalExports: exportedSymbols
        .map((symbol) => symbol.getName())
        .filter((exportName) => exportName !== name && exportName !== propsName && exportName !== "default")
        .sort(compareText),
      anatomy: anatomyFromSpec(spec),
      props,
      linkedComponents,
      ...(family ? { documentationUrl: family.documentationUrl } : {}),
      swiftUIMap,
      tokens: tokensFromSpec(spec, declaredTokens),
      keyboard: keyboardFromSpec(spec),
      variants: literalValuesForProp(checker, propsSymbol, "variant"),
      variantPages: variantPagesFor(slug, docs),
    })
  }

  const root = program.getSourceFile(resolve(liquidifyRoot, "packages/@liquidify/react/dist/index.d.ts"))!
  const symbols = moduleExports(checker, root)
  for (const symbol of symbols) {
    const name = symbol.getName()
    if (!/^[A-Z]/.test(name) || name.endsWith("Props") || components.some((c) => c.name === name)) continue
    const propsSymbol = symbols.find((s) => s.getName() === `${name}Props`)
    const target = resolvedSymbol(checker, symbol)
    if (!propsSymbol || !(target.flags & ts.SymbolFlags.Value)) continue
    const slug = storybookSlug(name)
    components.push({
      slug,
      name,
      packageName: "@liquidify/react",
      category: "uncategorized",
      maturity: "experimental",
      summary: ts.displayPartsToString(target.getDocumentationComment(checker)),
      importPath: "@liquidify/react",
      sourcePath: repositoryPath(target.declarations![0].getSourceFile().fileName),
      documentationStatus: "missing",
      storyIds: [],
      additionalExports: [],
      anatomy: [],
      props: propsForSymbol(checker, symbol, repositoryPath, apiTypeEvidence[slug] = {}),
      swiftUIMap: [],
      tokens: [],
      keyboard: [],
      variants: literalValuesForProp(checker, propsSymbol, "variant"),
      variantPages: [],
    })
  }

  const exportedSlugs = new Set(components.map((component) => component.slug))
  const componentDirectory = resolve(reactSourceDirectory, "components")
  for (const entry of await readdir(componentDirectory, { withFileTypes: true })) {
    if (!entry.isDirectory() || exportedSlugs.has(entry.name)) continue
    const specPath = resolve(componentDirectory, entry.name, "spec.md")
    if (!(await pathExists(specPath))) continue
    if (SPEC_ONLY_EXCLUSIONS[entry.name] === undefined && !componentFamilies.some(f => f.members.some(m => m.sourcePath === `packages/@liquidify/react/src/components/${entry.name}/${entry.name}.tsx`))) {
      diagnostics.push({
        severity: "error",
        code: "spec-without-export",
        message: `${entry.name} has a component spec but no public component export.`,
        source: repositoryPath(specPath),
      })
    }
  }

  const catalog = await Promise.all(components.map(async component => {
    const shared = components.flatMap(parent => parent.linkedComponents ?? []).find(member => member.canonicalSlug === component.slug)
    const entry = shared ? { ...component, sourcePath: shared.sourcePath, specPath: shared.specPath } : component
    if (!hasTemplate(component.slug)) return entry
    const page = JSON.parse(await readUtf8(resolve(liquidifyRoot, "docs/components", component.slug, "documentation/template.json")))
    const documentationStatus: DocumentationStatus = page.status === "ready" ? "stable" : "draft"
    return { ...entry, documentationStatus, documentationUrl: `/docs/components/${component.slug}` }
  }))
  return catalog.sort((left, right) => compareText(left.slug, right.slug))
}

async function filesUnder(directory: string): Promise<string[]> {
  const result: string[] = []
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = resolve(directory, entry.name)
    if (entry.isDirectory()) result.push(...(await filesUnder(path)))
    else if (entry.isFile() && entry.name !== "metadata.json") result.push(path)
  }
  return result.sort(compareText)
}
async function main() {
  const packages = await buildPackages()
  const info = packages.find((p) => p.name === `@liquidify/${selected}`)!
  const diagnostics: CatalogDiagnostic[] = []
  const components = selected === "react" ? await buildComponents(packages, new Map(), diagnostics) : []
  if (selected === "motion") {
    const family = componentFamilies.find(f => f.packageName === "@liquidify/motion")!
    const path = resolve(packageRoot, "dist/react.d.ts")
    const program = ts.createProgram([path], { strict: true, skipLibCheck: true, module: ts.ModuleKind.NodeNext, moduleResolution: ts.ModuleResolutionKind.NodeNext, types: [] })
    const checker = program.getTypeChecker()
    const symbol = moduleExports(checker, program.getSourceFile(path)!).find(s => s.name === family.name)
    components.push({
      slug: family.slug, name: family.name, packageName: "@liquidify/motion", category: "Layout", maturity: "experimental",
      summary: "Combines glass surfaces and coordinates transitions between their stable identities.",
      importPath: family.importPath, sourcePath: family.sourcePath!, documentationUrl: family.documentationUrl,
      retiredNames: family.retiredNames, retiredSlugs: family.retiredSlugs,
      documentationStatus: "stable", storyIds: [], additionalExports: [], anatomy: [],
      props: propsForSymbol(checker, symbol, repositoryPath, apiTypeEvidence[family.slug] = {}),
      linkedComponents: linkedComponentsFor(checker, symbol, family).map(({specPath, ...member}) => member),
      swiftUIMap: [{swiftUI: "GlassEffectContainer", react: "GlassEffectContainer", relationship: "direct", notes: "React owns live DOM surfaces; item IDs coordinate appearance and disappearance."}],
      tokens: [], keyboard: [], variants: [], variantPages: [],
    })
  }
  const hash = (value: string | Buffer) => createHash("sha256").update(value).digest("hex")
  const artifacts: Record<string, string> = {}
  for (const file of await filesUnder(resolve(packageRoot, "dist")))
    if (!toPosix(relative(packageRoot, file)).startsWith("dist/documentation/"))
      artifacts[toPosix(relative(packageRoot, file))] = hash(await readFile(file))
  for (const entry of info.exports)
    if (entry.runtimePath !== "./dist/metadata.json" && !entry.runtimePath.startsWith("./dist/documentation/"))
      artifacts[entry.runtimePath.replace(/^\.\//, "")] = hash(await readFile(resolve(packageRoot, entry.runtimePath)))
  // Documentation declarations participate in the exported symbol catalog even
  // after tsup cleans dist. Materialize their maintained source before analysis.
  if (selected === "react") {
    for (const [source, destination] of [
      ["docs/component-documentation/template.types.d.ts", "dist/documentation/templates/template.types.d.ts"],
      ["scripts/documentation/check-exports.d.ts", "dist/documentation/check-exports.d.ts"],
    ]) {
      const declaration = await readFile(resolve(liquidifyRoot, source))
      const target = resolve(packageRoot, destination)
      if (checking) {
        if (!declaration.equals(await readFile(target))) throw new Error(`Stale documentation declarations: ${source}`)
      } else {
        await mkdir(dirname(target), { recursive: true })
        await writeFile(target, declaration)
      }
    }
  }
  const roots = info.exports.flatMap((e) => (e.typesPath ? [resolve(packageRoot, e.typesPath)] : []))
  const program = ts.createProgram(roots, {
    types: [],
    module: ts.ModuleKind.NodeNext,
    moduleResolution: ts.ModuleResolutionKind.NodeNext,
    skipLibCheck: true,
  })
  const checker = program.getTypeChecker()
  const symbols = info.exports.flatMap((entry) => {
    if (!entry.typesPath) return []
    const source = program.getSourceFile(resolve(packageRoot, entry.typesPath))!
    return moduleExports(checker, source).map((symbol) => ({
      name: symbol.name,
      importPath: entry.importPath,
      declaration: checker.typeToString(
        resolvedSymbol(checker, symbol).flags & ts.SymbolFlags.Value
          ? checker.getTypeOfSymbolAtLocation(resolvedSymbol(checker, symbol), source)
          : checker.getDeclaredTypeOfSymbol(resolvedSymbol(checker, symbol)),
        source,
        // Keep symbol descriptions and dependency fingerprints portable across
        // worktrees, including when a dependency build comes from Turbo's cache.
        ts.TypeFormatFlags.NoTruncation | ts.TypeFormatFlags.UseAliasDefinedOutsideCurrentScope,
      ).replace(/import\("([^"]+)"\)/g, (reference, target: string) => {
        // Anonymous compound signatures can still name an internal declaration.
        // Show the module relative to the public .d.ts that declares the entry.
        if (!target.startsWith(toPosix(packageRoot) + "/dist/")) return reference
        const local = toPosix(relative(dirname(source.fileName), target))
        return `import("${local.startsWith(".") ? local : "./" + local}.js")`
      }),
      kind: resolvedSymbol(checker, symbol).flags & ts.SymbolFlags.Value ? "value" : "type",
    }))
  })
  const dependencies: Record<string, { version: string; fingerprint: string }> = {}
  for (const name of info.dependencies.filter((n) => n.startsWith("@liquidify/"))) {
    const metadata = JSON.parse(await readUtf8(resolve(liquidifyRoot, "packages", name, "dist/metadata.json")))
    dependencies[name] = { version: metadata.package.version, fingerprint: metadata.fingerprint }
  }
  const guidanceRoot = resolve(scriptDirectory, "guidance")
  const docs = (await readdir(guidanceRoot))
    .filter((n) => n.endsWith(".md"))
    .sort()
    .map((name) => ({ id: name.slice(0, -3), path: `scripts/metadata/guidance/${name}` }))
  const guidance =
    selected === "react"
      ? await Promise.all(
          docs.map(async (d) => ({
            ...d,
            title: (await readUtf8(resolve(liquidifyRoot, d.path))).split("\n")[0].replace(/^# /, ""),
            content: await readUtf8(resolve(liquidifyRoot, d.path)),
          })),
        )
      : []
  const exampleRoot = resolve(scriptDirectory, "examples")
  const examples =
    selected === "react"
      ? await Promise.all(
          (await readdir(exampleRoot))
            .filter((n) => n.endsWith(".tsx"))
            .sort()
            .map(async (name) => ({
              id: name.slice(0, -4),
              language: "tsx",
              source: `scripts/metadata/examples/${name}`,
              code: await readUtf8(resolve(exampleRoot, name)),
            })),
        )
      : []
  const tokens =
    selected === "tokens" ? JSON.parse(await readUtf8(resolve(packageRoot, "build/web/tokens.json"))) : null
  const payload = {
    schemaVersion: 3,
    package: info,
    artifacts,
    dependencies,
    symbols,
    components,
    diagnostics,
    guidance,
    examples,
    tokens,
    evidence: { api: "emitted-declarations", behavior: "specification-intent; verify against runtime tests" },
  }
  if (selected === "react" || selected === "motion") {
    const apiPath = "dist/documentation/api-type-evidence.json"
    const apiBytes = stableJson({schemaVersion: 2, components: apiTypeEvidence})
    const target = resolve(packageRoot, apiPath)
    if (checking) { if (await readUtf8(target) !== apiBytes) throw new Error("Stale API callable evidence") }
    else { await mkdir(dirname(target), {recursive: true}); await writeFile(target, apiBytes) }
    artifacts[apiPath] = hash(apiBytes)
  }
  if (selected === "react") {
    Object.assign(artifacts, await buildComponentDocumentation(liquidifyRoot, payload, checking))
    Object.assign(artifacts, await buildTemplates(liquidifyRoot, payload, checking))
    Object.assign(artifacts, await buildDocumentationValidation(liquidifyRoot, checking))
  }
  const metadata = stableJson({ ...payload, fingerprint: hash(JSON.stringify(payload)) })
  const destination = resolve(packageRoot, "dist/metadata.json")
  if (checking) {
    if ((await readUtf8(destination)) !== metadata) throw new Error(`${info.name}: stale metadata; rebuild package`)
  } else await writeFile(destination, metadata)
  if (diagnostics.some((d) => d.severity === "error"))
    throw new Error(JSON.stringify(diagnostics.filter((d) => d.severity === "error")))
  console.log(
    `${checking ? "Verified" : "Generated"} ${info.name}: ${info.exports.length} exports, ${symbols.length} symbols, ${components.length} components`,
  )
}
await main()
