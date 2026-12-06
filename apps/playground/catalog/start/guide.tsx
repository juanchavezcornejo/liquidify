"use client"
import { Link, Text } from "@liquidify/react"
import "@liquidify/react/styles.css"

const examples = [
  ["Components", "Try a React control", "controls-button--default"],
  ["Glass", "Compare materials over a backdrop", "engine--default"],
  ["Motion", "Replay a spring", "motion-springs--default"],
  ["Tokens", "Apply semantic colors", "tokens--default"],
  ["MCP", "Look up a component", "mcp--default"],
] as const
export default function Guide() {
  return (
    <nav aria-label="Package examples" style={{ display: "grid", gap: "var(--lq-space-12)" }}>
      {examples.map(([name, description, id]) => (
        <div key={id}>
          <Link aria-label={name} target="_top" href={`/playground/index.html?path=/story/${id}`}>
            {name}
          </Link>
          <Text> · {description}</Text>
        </div>
      ))}
      <Text>
        Use Controls to adjust an example. Change the theme or viewport in the toolbar. Component, Glass, and Motion
        stories include React source you can copy.
      </Text>
    </nav>
  )
}
