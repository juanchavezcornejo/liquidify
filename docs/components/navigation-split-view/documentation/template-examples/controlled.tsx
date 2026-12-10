import { useState } from "react"
import { Button, Heading, Text } from "@liquidify/react"
import {
  NavigationSplitView,
  type NavigationSplitViewVisibility,
} from "@liquidify/react/navigation-split-view"
import "@liquidify/react/styles.css"
import "./preview.css"

export default function App() {
  const [visibility, setVisibility] =
    useState<NavigationSplitViewVisibility>("all")
  const [pinned, setPinned] = useState(true)
  const [message, setMessage] = useState("Trip notes are pinned.")
  return (
    <div className="split-example-viewport" data-doc-example="navigation-split-view">
      <NavigationSplitView
        value={visibility}
        onChange={(next) => {
          if (pinned && next === "detailOnly") {
            setMessage("Trip notes are pinned. Unpin them to hide the sidebar.")
            return
          }
          setVisibility(next)
        }}
        onPresentationChange={(change) => {
          if (change.target === "sidebar") {
            setMessage(
              change.current
                ? "The sidebar is visible."
                : "The sidebar is hidden.",
            )
          }
        }}
        defaultPreferredCompactColumn="detail"
        backLabel="Back to trip notes"
        title="Trip plan"
        skipLinkLabel="Skip to trip plan"
        sidebarProps={{ "aria-label": "Trip notes" }}
        sidebarToggleLabels={{
          show: "Show trip notes",
          hide: "Hide trip notes",
        }}
        topBar={null}
        bottomBar={null}
        sidebar={(layout) => (
          <div className="split-column">
            <Heading as="h2" variant="subsection" tabIndex={-1}>
              Trip notes
            </Heading>
            <Text as="p">Meet at the west gate.</Text>
            {layout.compactLayout && (
              <Button
                aria-label="Open trip plan"
                onClick={() => layout.setPreferredCompactColumn("detail")}
              >
                Open trip plan
              </Button>
            )}
          </div>
        )}
      >
        <div className="split-column">
          <Heading as="h1" tabIndex={-1}>
            Trip plan
          </Heading>
          <Text as="p">
            Choose whether the notes stay visible beside the plan in a wide
            window.
          </Text>
          <Button
            aria-label={pinned ? "Unpin trip notes" : "Pin trip notes"}
            onClick={() => {
              setPinned(!pinned)
              if (!pinned) setVisibility("all")
              setMessage(
                pinned ? "Trip notes are unpinned." : "Trip notes are pinned.",
              )
            }}
          >
            {pinned ? "Unpin trip notes" : "Pin trip notes"}
          </Button>
          <Text as="p" role="status">
            {message}
          </Text>
        </div>
      </NavigationSplitView>
    </div>
  )
}
