"use client"
import { Button, Code, ColorPicker, Figure, Text } from "@liquidify/react"
import { useState } from "react"
import "@liquidify/react/styles.css"

export default function OverlayInk({ label = "Overlay ink" }: { label?: string } = {}) {
  const [ink, setInk] = useState("#22668c80")
  return (
    <div style={{ display: "grid", gap: "var(--lq-space-16)", minInlineSize: 0, maxInlineSize: "28rem" }}>
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "var(--lq-space-8)",
        }}
      >
        <ColorPicker label={label} value={ink} onChange={setInk} supportsOpacity />
        <Text as="p" variant="footnote">
          Selected ink <Code dir="ltr">{ink}</Code>
        </Text>
      </div>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
          gap: "var(--lq-space-12)",
        }}
      >
        {[
          { paper: "White paper", fill: "#ffffff" },
          { paper: "Dark paper", fill: "#162733" },
        ].map(({ paper, fill }) => (
          <Figure key={paper} caption={paper}>
            <svg
              viewBox="0 0 160 72"
              width="160"
              height="72"
              style={{
                display: "block",
                inlineSize: "100%",
                borderRadius: "var(--lq-radius-10)",
              }}
              aria-hidden="true"
            >
              <rect width="160" height="72" fill={fill} />
              <rect x="20" y="22" width="120" height="28" rx="6" fill={ink} />
              <rect x="0.5" y="0.5" width="159" height="71" rx="9.5" fill="none" stroke="var(--lq-color-separator)" />
            </svg>
          </Figure>
        ))}
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "var(--lq-space-8)" }}>
        <Button variant="plain" type="button" aria-label="Use opaque blue" onClick={() => setInk("#22668c")}>
          Use opaque blue
        </Button>
        <Button variant="plain" type="button" aria-label="Use translucent blue" onClick={() => setInk("#22668c80")}>
          Use translucent blue
        </Button>
      </div>
    </div>
  )
}
