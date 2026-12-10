"use client"

import { CodeBlock, DisclosureGroup, Heading, SegmentedControl } from "@liquidify/react"
import { useState } from "react"
import "@liquidify/react/styles.css"

type Recording = { tool: string; input: Record<string, unknown>; result: { data: unknown } }
const labels = { copy: "Copy code", copied: "Copied", copyFailed: "Copy failed" }
export function Walkthrough({ records }: { records: Recording[] }) {
  const [choice, setChoice] = useState("0")
  const recording = records[Number(choice)] ?? records[0]
  if (!recording) return null
  const { tool, input, result } = recording
  const { data, ...metadata } = result
  const nodeSource = `import { loadCatalog } from "@liquidify/mcp/server"\nimport { queryCatalog } from "@liquidify/mcp/catalog"\n\nconst catalog = await loadCatalog({ bundled: true })\nconst result = queryCatalog(catalog, ${JSON.stringify(tool)}, ${JSON.stringify(input)})\nconsole.log(JSON.stringify(result, null, 2))`
  return (
    <div style={{ display: "grid", gap: "var(--lq-space-12)", gridTemplateColumns: "minmax(0, 1fr)" }}>
      <SegmentedControl aria-label="Recorded request" value={choice} onChange={setChoice}>
        {records.map(({ input, tool }, i) => (
          <SegmentedControl.Item key={`${tool}:${JSON.stringify(input)}`} value={String(i)}>
            {String(Object.values(input)[0] ?? tool)}
          </SegmentedControl.Item>
        ))}
      </SegmentedControl>
      <Heading as="h2" variant="subsection">
        {tool}
      </Heading>
      <CodeBlock
        data-wrap-code=""
        filename="Request"
        language="json"
        source={JSON.stringify(input, null, 2)}
        labels={labels}
      />
      <DisclosureGroup label="Run in Node">
        <CodeBlock data-wrap-code="" filename="query.mjs" language="js" labels={labels} source={nodeSource} />
      </DisclosureGroup>
      <DisclosureGroup label="Recorded package response" animated={false}>
        <CodeBlock
          data-wrap-code=""
          filename="Result"
          language="json"
          source={JSON.stringify({ data, ...metadata }, null, 2)}
          labels={labels}
        />
      </DisclosureGroup>
    </div>
  )
}
