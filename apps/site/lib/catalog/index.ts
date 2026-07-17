import catalogData from "../../.generated/catalog.json"
import type { CatalogComponent, CatalogPackage, ComponentCatalog } from "./types"

export const catalog = catalogData as ComponentCatalog

export const catalogPackages = catalog.packages
export const catalogComponents = catalog.components

export function getCatalogPackage(name: string): CatalogPackage | undefined {
  return catalogPackages.find((item) => item.name === name)
}

export function getCatalogComponent(slug: string): CatalogComponent | undefined {
  return catalogComponents.find(
    (item) => item.slug === slug || item.variantPages.some((variant) => variant.slug === slug),
  )
}

export function getStableComponents(): readonly CatalogComponent[] {
  return catalogComponents.filter((item) => item.maturity === "stable")
}

export function getExperimentalComponents(): readonly CatalogComponent[] {
  return catalogComponents.filter((item) => item.maturity === "experimental")
}

export type {
  CatalogComponent,
  CatalogDiagnostic,
  CatalogExport,
  CatalogPackage,
  CatalogProp,
  CatalogSearchRecord,
  CatalogVariantPage,
  ComponentCatalog,
  DocumentationStatus,
  KeyboardEntry,
  Maturity,
  SwiftUIMapEntry,
} from "./types"
