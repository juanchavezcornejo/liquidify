"use client"

import "@liquidify/react/styles.css"
import { Figure } from "@liquidify/react/figure"

function LayoutDiagram({ label }: { label: string }) {
  return (
    <svg
      style={{ maxInlineSize: "100%", height: "auto" }}
      width="320"
      height="104"
      viewBox="0 0 320 104"
      role="img"
      aria-label={label}
      fill="none"
    >
      <rect x="1" y="1" width="318" height="102" rx="8" stroke="currentColor" strokeWidth="2" />
      <path d="M90 2v100" stroke="currentColor" strokeWidth="2" />
      <g stroke="currentColor" strokeWidth="4" strokeLinecap="round">
        <path d="M16 24h50 M16 44h35 M16 64h42" />
        <path d="M110 24h76" strokeWidth="7" />
        <path d="M110 45h170 M110 61h153 M110 77h124" />
      </g>
    </svg>
  )
}

export default function Example({ caption = "The section list stays in view while you read." }: { caption?: string }) {
  return (
    <div style={{ display: "grid", gap: "var(--lq-space-12)", minInlineSize: 0 }}>
      <Figure caption={caption}>
        <LayoutDiagram label="A narrow navigation column to the left of a wider document pane" />
      </Figure>
    </div>
  )
}
