"use client"

import { Button } from "@liquidify/react/button"
import { NavigationStack } from "@liquidify/react/navigation-stack"
import { Text } from "@liquidify/react/text"
import "@liquidify/react/styles.css"

type Destination = "Chapter" | "Notes"

export default function OpenChapter({ backLabel = "Back" }: { backLabel?: string } = {}) {
  return (
    <div style={{ minWidth: 0, height: "14rem" }}>
      <NavigationStack<Destination>
        backLabel={backLabel}
        getDestinationKey={(value) => value}
        renderDestination={(value, navigation) => (
          <div style={{ display: "grid", justifyItems: "start", alignContent: "start", gap: "var(--lq-space-12)" }}>
            <Text as="h2" variant="title2" tabIndex={-1}>
              {value}
            </Text>
            <Text as="p">
              {value === "Chapter"
                ? "Read the chapter, then open its notes."
                : "These notes are the current destination."}
            </Text>
            {value === "Chapter" && (
              <Button aria-label="Open notes" onClick={() => navigation.push("Notes")}>
                Open notes
              </Button>
            )}
            {value === "Notes" && (
              <Button aria-label="Return to library" onClick={navigation.popToRoot}>
                Return to library
              </Button>
            )}
          </div>
        )}
      >
        {(navigation) => (
          <div style={{ display: "grid", justifyItems: "start", alignContent: "start", gap: "var(--lq-space-12)" }}>
            <Text as="h2" variant="title2" tabIndex={-1}>
              Library
            </Text>
            <Text as="p">Choose a chapter to explore.</Text>
            <Button aria-label="Open chapter" onClick={() => navigation.push("Chapter")}>
              Open chapter
            </Button>
          </div>
        )}
      </NavigationStack>
    </div>
  )
}
