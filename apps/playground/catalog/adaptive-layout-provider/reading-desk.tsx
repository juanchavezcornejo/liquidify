"use client"

import "@liquidify/react/styles.css"
import {
  AdaptiveLayoutProvider,
  Heading,
  Text,
  useAdaptiveLayoutContext,
  useNavigationSplitView,
} from "@liquidify/react"
import { useRef } from "react"

function ReadingDeskContent() {
  const layout = useAdaptiveLayoutContext()
  if (!layout) return null
  return (
    <div style={{ display: "grid", gap: "var(--lq-space-12)", minInlineSize: 0 }}>
      <Text variant="footnote" role="status">
        {layout.compactLayout ? "Stacked" : "Side by side"}
      </Text>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: layout.compactLayout ? "minmax(0, 1fr)" : "2fr 1fr",
          gap: "var(--lq-space-16)",
        }}
      >
        <section style={{ display: "grid", gap: "var(--lq-space-12)", minInlineSize: 0 }}>
          <Heading as="h2" variant="section">
            The night crossing
          </Heading>
          <Text>At dusk the crew set out from the sheltered cove.</Text>
        </section>
        <aside style={{ display: "grid", gap: "var(--lq-space-12)", minInlineSize: 0 }}>
          <Heading as="h3" variant="subsection">
            Reading notes
          </Heading>
          <Text>Compare the two accounts of the crossing.</Text>
        </aside>
      </div>
    </div>
  )
}
export default function ReadingDesk({ deskWidth = "full" }: { deskWidth?: "full" | "compact" }) {
  const rootRef = useRef<HTMLElement>(null)
  const scrollRef = useRef<HTMLElement>(null)
  const layout = useNavigationSplitView({ rootRef, scrollRef })
  return (
    <section
      {...layout.getRootProps()}
      aria-label="Reading desk"
      style={{ inlineSize: deskWidth === "compact" ? "min(100%, 24rem)" : "100%" }}
    >
      <AdaptiveLayoutProvider controller={layout}>
        <section {...layout.getScrollProps()} aria-label="Reading area">
          <ReadingDeskContent />
        </section>
      </AdaptiveLayoutProvider>
    </section>
  )
}
