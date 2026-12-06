"use client"

import "@liquidify/react/styles.css"
import { CodeBlock } from "@liquidify/react"

const source =
  "pnpm export:guides --include content/field-notes/coastal-migration/edition-four/illustrated-study-guide.md"
export default function ExportGuide() {
  return (
    <CodeBlock
      source={source}
      filename="export-guides.sh"
      language="bash"
      languageLabel="Terminal"
      labels={{
        copy: "Copy export command",
        copied: "Export command copied",
        copyFailed: "Could not copy the export command",
        code: "Export command",
      }}
    />
  )
}
