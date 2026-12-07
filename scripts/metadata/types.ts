export const CATALOG_SCHEMA_VERSION = 2 as const

export type Maturity = "stable" | "experimental"

export type DocumentationStatus = "stable" | "beta" | "draft" | "missing"

export type CatalogExportKind = "root" | "component" | "stylesheet" | "data" | "utility"

export interface CatalogExport {
  readonly subpath: string
  readonly importPath: string
  readonly kind: CatalogExportKind
  readonly typesPath?: string
  readonly runtimePath: string
}

export interface CatalogPackage {
  readonly name: `@liquidify/${string}`
  readonly version: string
  readonly maturity: Maturity
  readonly summary: string
  readonly install: string
  readonly peerDependencies: Readonly<Record<string, string>>
  readonly dependencies: readonly string[]
  readonly exports: readonly CatalogExport[]
}

export interface CatalogPart {
  readonly name: string
  readonly description: string
}

export interface CatalogPropBranch {
  readonly name: string
  readonly type: string
  readonly required: boolean
  readonly description: string
  readonly defaultValue?: string
}

export interface NamedTypeReference {
  readonly name: string
  readonly description: string
  readonly definition?: string
  readonly nullable?: boolean
  readonly fields: readonly { name: string; type: string; optional: boolean; description: string }[]
}

export interface CatalogProp {
  readonly name: string
  readonly type: string
  readonly required: boolean
  readonly description: string
  readonly defaultValue?: string
  readonly declaredIn: string
  readonly typeReference?: NamedTypeReference
  /** Allowed union branches, present only when the property's contract varies. */
  readonly branches?: readonly CatalogPropBranch[]
}

export interface SwiftUIMapEntry {
  readonly swiftUI: string
  readonly react: string
  readonly notes: string
  readonly relationship: "direct" | "renamed" | "web-only" | "extension"
}

export interface KeyboardEntry {
  readonly key: string
  readonly action: string
}

export interface CatalogVariantPage {
  readonly slug: string
  readonly variant: string
  readonly title: string
  readonly docsPath: string
  readonly documentationStatus: DocumentationStatus
}

export interface CatalogComponent {
  readonly slug: string
  readonly name: string
  readonly packageName: "@liquidify/react" | "@liquidify/glass" | "@liquidify/motion"
  readonly category: string
  readonly maturity: Maturity
  readonly summary: string
  readonly importPath: string
  readonly sourcePath: string
  readonly specPath?: string
  readonly docsPath?: string
  readonly documentationStatus: DocumentationStatus
  readonly storyIds: readonly string[]
  readonly additionalExports: readonly string[]
  readonly anatomy: readonly CatalogPart[]
  readonly props: readonly CatalogProp[]
  readonly linkedComponents?: readonly CatalogLinkedComponent[]
  readonly documentationUrl?: string
  readonly retiredNames?: readonly string[]
  readonly retiredSlugs?: readonly string[]
  readonly swiftUIMap: readonly SwiftUIMapEntry[]
  readonly tokens: readonly string[]
  readonly keyboard: readonly KeyboardEntry[]
  readonly variants: readonly string[]
  readonly variantPages: readonly CatalogVariantPage[]
}

export interface CatalogLinkedComponent {
  readonly member: string
  readonly usageName: string
  readonly relationship: "owned" | "shared"
  readonly canonicalSlug?: string
  readonly anchor: string
  readonly sourcePath: string
  readonly specPath?: string
  readonly retiredNames: readonly string[]
  readonly retiredSlugs: readonly string[]
  readonly props: readonly CatalogProp[]
}

export interface CatalogDiagnostic {
  readonly severity: "warning" | "error"
  readonly code: string
  readonly message: string
  readonly source?: string
}

export interface ComponentCatalog {
  readonly schemaVersion: typeof CATALOG_SCHEMA_VERSION
  readonly packages: readonly CatalogPackage[]
  readonly components: readonly CatalogComponent[]
  readonly diagnostics: readonly CatalogDiagnostic[]
}

export interface CatalogSearchRecord {
  readonly id: string
  readonly url: string
  readonly title: string
  readonly description: string
  readonly content: string
  readonly tags: readonly string[]
  readonly maturity: Maturity
}
