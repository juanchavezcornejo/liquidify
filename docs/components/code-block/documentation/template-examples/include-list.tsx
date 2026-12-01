import { CodeBlock } from "@liquidify/react/code-block"
import "@liquidify/react/styles.css"
import "./example.css"

const source = `{
  "include": ["content/guides/accessibility/keyboard-navigation.md"]
}
`

export default function IncludeList() {
  return (
    <div data-doc-example className="code-block-example">
      <CodeBlock
        filename="guides.json"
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
