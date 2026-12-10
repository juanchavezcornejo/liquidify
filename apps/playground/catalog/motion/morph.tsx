"use client"

import { GlassEffectContainer } from "@liquidify/motion/react"
import { Button, Text } from "@liquidify/react"
import { useState } from "react"
import "@liquidify/react/styles.css"
import "@liquidify/motion/morph.css"

export default function Morph({ panels = false }: { panels?: boolean }) {
  const [expanded, setExpanded] = useState(false)
  const [result, setResult] = useState("Draft")
  return (
    <div style={{ display: "grid", gap: "var(--lq-space-16)", justifyItems: "start" }}>
      <GlassEffectContainer
        transitionKey={String(expanded)}
        style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "var(--lq-space-12)" }}
      >
        <GlassEffectContainer.Item morphId="summary">
          <Button aria-label={expanded ? "Collapse" : "Expand"} onClick={() => setExpanded(!expanded)}>
            {expanded ? "Collapse" : "Expand"}
          </Button>
        </GlassEffectContainer.Item>
        {(panels ? ["Outline", "Notes"] : ["Approve", "Archive"]).map((label) => (
          <GlassEffectContainer.Item morphId={label} sourceId="summary" present={expanded} key={label}>
            {panels ? (
              <div style={{ display: "block", padding: "var(--lq-space-16)" }}>
                <Text>{label}</Text>
              </div>
            ) : (
              <Button aria-label={label} onClick={() => setResult(label === "Approve" ? "Approved" : "Archived")}>
                {label}
              </Button>
            )}
          </GlassEffectContainer.Item>
        ))}
      </GlassEffectContainer>
      {!panels && <Text role="status">{result}</Text>}
    </div>
  )
}
