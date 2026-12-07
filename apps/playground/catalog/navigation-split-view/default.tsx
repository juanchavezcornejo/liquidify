"use client"

import { Button, Heading, Icon, Text } from "@liquidify/react"
import { NavigationSplitView } from "@liquidify/react/navigation-split-view"
import { useState } from "react"
import "@liquidify/react/styles.css"

const walks = [
  {
    name: "Harbor loop",
    note: "Follow the quay to the lighthouse. Allow 45 minutes.",
  },
  {
    name: "Garden path",
    note: "Start at the greenhouse and finish by the pond. Allow 20 minutes.",
  },
] as const

export default function App({
  variant = "automatic",
}: {
  variant?: "automatic" | "balanced" | "prominentDetail"
} = {}) {
  const [walk, setWalk] = useState<(typeof walks)[number]>(walks[0])
  return (
    <div>
      <style>{`[data-route-preview] { height: min(26rem, 68vh); }`}</style>
      <NavigationSplitView
        data-route-preview=""
        variant={variant}
        defaultPreferredCompactColumn="sidebar"
        title="Walk details"
        skipLinkLabel="Skip to walk details"
        backLabel="Back to walks"
        sidebarProps={{ "aria-label": "Walk collection" }}
        sidebarToggleLabels={{ show: "Show walks", hide: "Hide walks" }}
        topBar={null}
        bottomBar={null}
        sidebar={(layout) => (
          <div
            style={{
              display: "grid",
              justifyItems: "start",
              alignContent: "start",
              gap: "var(--lq-space-12)",
              padding: "var(--lq-space-16)",
            }}
          >
            <Heading as="h2" variant="subsection" tabIndex={-1}>
              Coastal walks
            </Heading>
            {walks.map((item) => (
              <Button
                key={item.name}
                aria-label={item.name}
                aria-pressed={walk === item}
                leadingIcon={walk === item ? <Icon name="checkmark" /> : undefined}
                variant={walk === item ? "glassProminent" : "glass"}
                onClick={() => {
                  setWalk(item)
                  layout.setPreferredCompactColumn("detail")
                }}
              >
                {item.name}
              </Button>
            ))}
          </div>
        )}
      >
        <div
          style={{
            display: "grid",
            justifyItems: "start",
            alignContent: "start",
            gap: "var(--lq-space-12)",
            padding: "var(--lq-space-16)",
          }}
        >
          <Heading as="h2" tabIndex={-1}>
            {walk.name}
          </Heading>
          <Text as="p">{walk.note}</Text>
        </div>
      </NavigationSplitView>
    </div>
  )
}
