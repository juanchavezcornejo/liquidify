import { useState } from "react"
import { Button, Heading, Icon, Text } from "@liquidify/react"
import { NavigationSplitView } from "@liquidify/react/navigation-split-view"
import "@liquidify/react/styles.css"
import "./preview.css"

const walks = [
  {
    name: "Harbor loop",
    note: "Follow the quay to the lighthouse. Allow 45 minutes.",
  },
  {
    name: "Garden path",
    note: "Start at the greenhouse and finish by the pond. Allow 20 minutes.",
  },
]

export default function App() {
  const [walk, setWalk] = useState(walks[0]!)
  return (
    <div className="split-example-viewport" data-doc-example="navigation-split-view">
      <NavigationSplitView
        title="Walk details"
        skipLinkLabel="Skip to walk details"
        backLabel="Back to walks"
        sidebarProps={{ "aria-label": "Walk collection" }}
        sidebarToggleLabels={{ show: "Show walks", hide: "Hide walks" }}
        topBar={null}
        bottomBar={null}
        sidebar={(layout) => (
          <div className="split-column">
            <Heading as="h2" variant="subsection" tabIndex={-1}>
              Coastal walks
            </Heading>
            {walks.map((item) => (
              <Button
                key={item.name}
                aria-label={item.name}
                aria-pressed={walk === item}
                leadingIcon={
                  walk === item ? <Icon name="checkmark" /> : undefined
                }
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
        <div className="split-column">
          <Heading as="h1" tabIndex={-1}>
            {walk.name}
          </Heading>
          <Text as="p">{walk.note}</Text>
        </div>
      </NavigationSplitView>
    </div>
  )
}
