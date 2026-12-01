import { useState } from "react"
import { Button } from "@liquidify/react/button"
import { CodeBlock, type CodeToken } from "@liquidify/react/code-block"
import "@liquidify/react/styles.css"
import "./example.css"

const source = "pnpm --version\n"
const tokens: readonly CodeToken[] = [
  { content: "pnpm", kind: "command" },
  { content: " " },
  { content: "--version", kind: "option" },
  { content: "\n" },
]

export default function ShellTokens() {
  const [highlighted, setHighlighted] = useState(true)
  return (
    <div data-doc-example className="code-block-example">
      <CodeBlock
        language="shellscript"
        languageLabel="Shell"
        source={source}
        tokens={highlighted ? tokens : [{ content: source }]}
        labels={{ code: "Check the pnpm version" }}
        showCopyButton={false}
        actions={
          <Button
            variant="bordered"
            size="small"
            aria-label="Syntax highlighting"
            aria-pressed={highlighted}
            onClick={() => setHighlighted((current) => !current)}
          >
            Syntax highlighting
          </Button>
        }
      />
    </div>
  )
}
