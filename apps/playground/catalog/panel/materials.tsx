"use client"

import "@liquidify/react/styles.css"
import { type GlassMaterial, Material } from "@liquidify/glass"
import { Heading, Panel, SegmentedControl, Text } from "@liquidify/react"
import { useState } from "react"

const materials = ["regular", "clear", "frosted"] as const

export default function App() {
  const [material, setMaterial] = useState<GlassMaterial>("regular")

  return (
    <div style={{ display: "grid", gap: "var(--lq-space-12)", minInlineSize: 0 }}>
      <SegmentedControl
        aria-label="Workspace material"
        value={material}
        onChange={(value) => {
          const next = materials.find((candidate) => candidate === value)
          if (next) setMaterial(next)
        }}
      >
        {materials.map((value) => (
          <SegmentedControl.Item key={value} value={value}>
            {value}
          </SegmentedControl.Item>
        ))}
      </SegmentedControl>
      <Material default={material}>
        <div style={{ display: "grid", gap: "var(--lq-space-12)", minInlineSize: 0 }}>
          <Panel
            label={
              <Heading as="h2" variant="subsection">
                Workspace tools
              </Heading>
            }
          >
            <Text>Uses the workspace material: {material}.</Text>
          </Panel>
          <Panel
            label={
              <Heading as="h2" variant="subsection">
                Proofing tools
              </Heading>
            }
            material="frosted"
          >
            <Text>Keeps its own frosted material.</Text>
          </Panel>
        </div>
      </Material>
    </div>
  )
}
