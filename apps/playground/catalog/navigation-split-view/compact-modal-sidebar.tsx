"use client"

import { Button, Heading, Icon, Text } from "@liquidify/react"
import { NavigationSplitView } from "@liquidify/react/navigation-split-view"
import { useState } from "react"
import "@liquidify/react/styles.css"

const notes = [
  { title: "Departures", text: "The first ferry leaves the harbor at 8 a.m." },
  {
    title: "Tickets",
    text: "Collect your ticket at the kiosk before boarding.",
  },
] as const

export default function App() {
  const [note, setNote] = useState<(typeof notes)[number]>(notes[0])
  return (
    <div>
      <style>{`[data-route-preview] { height: min(26rem, 68vh); }`}</style>
      <NavigationSplitView
        data-route-preview=""
        title="Ferry guide"
        skipLinkLabel="Skip to ferry guide"
        compactPresentation="modal"
        compactSidebarLabel="Guide sections"
        compactSidebarCloseLabel="Close sections"
        sidebarToggleLabels={{ show: "Show sections", hide: "Hide sections" }}
        sidebarProps={{ "aria-label": "Guide sections" }}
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
            <Heading as="h2" variant="subsection">
              Guide sections
            </Heading>
            {notes.map((item) => (
              <Button
                key={item.title}
                aria-label={item.title}
                aria-pressed={note === item}
                leadingIcon={note === item ? <Icon name="checkmark" /> : undefined}
                variant={note === item ? "glassProminent" : "glass"}
                onClick={() => {
                  setNote(item)
                  layout.setCompactOpen(false)
                }}
              >
                {item.title}
              </Button>
            ))}
          </div>
        )}
      >
        {(layout) => (
          <div
            style={{
              display: "grid",
              justifyItems: "start",
              alignContent: "start",
              gap: "var(--lq-space-12)",
              padding: "var(--lq-space-16)",
            }}
          >
            {layout.compactLayout && (
              <Button aria-label="Browse sections" onClick={() => layout.setCompactOpen(true)}>
                Browse sections
              </Button>
            )}
            <Heading as="h2">{note.title}</Heading>
            <Text as="p">{note.text}</Text>
          </div>
        )}
      </NavigationSplitView>
    </div>
  )
}
