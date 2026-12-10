"use client"

import "@liquidify/react/styles.css"
import { CodeBlock } from "@liquidify/react/code-block"

const source = `{
  "include": ["content/guides/accessibility/keyboard-navigation.md"]
}
`

export default function IncludeList({ filename = "guides.json" }: { filename?: string }) {
  return (
    <div style={{ display: "grid", gap: "var(--lq-space-12)", minInlineSize: 0 }}>
      <CodeBlock
        filename={filename}
        language="json"
        languageLabel="JSON"
        source={source}
        labels={{
          copy: "Copy configuration",
          copied: "Configuration copied",
          copyFailed: "Copy failed",
        }}
        footer="Save this file in the project root."
      />
    </div>
  )
}
