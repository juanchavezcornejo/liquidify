/** Inputs for validation against a built or unpacked Liquidify React package. */
export interface DocumentationExportOptions {
  packageRoot?: string
  sourceRoot?: string
  slugs?: string[]
  requireReady?: boolean
}

/** A structural error or pending documentation requirement. */
export interface DocumentationExportDiagnostic {
  severity: "error" | "warning"
  code: string
  path: string
  message: string
}

/** A documentation bundle checked against its package inventory. */
export interface DocumentationExportPage {
  slug: string
  format: "liquidify-component-template" | "liquidify-component-page"
  status: "draft" | "ready"
}

/** Validation results, with errors separated from pending requirements by severity. */
export interface DocumentationExportResult {
  valid: boolean
  pages: DocumentationExportPage[]
  diagnostics: DocumentationExportDiagnostic[]
}

/** Validate shipped documentation without repairing or writing any files. */
export function checkDocumentationExports(options?: DocumentationExportOptions): Promise<DocumentationExportResult>
