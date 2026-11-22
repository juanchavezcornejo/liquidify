export const CATALOG_SCHEMA_VERSION = 1 as const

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

export interface CatalogProp {
  readonly name: string
  readonly type: string
  readonly required: boolean
  readonly description: string
  readonly defaultValue?: string
  readonly declaredIn: string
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
  readonly packageName: "@liquidify/react"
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
  readonly swiftUIMap: readonly SwiftUIMapEntry[]
  readonly tokens: readonly string[]
  readonly keyboard: readonly KeyboardEntry[]
  readonly variants: readonly string[]
  readonly variantPages: readonly CatalogVariantPage[]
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
