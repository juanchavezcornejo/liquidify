import { useState } from "react"
import { Button, Heading, Icon, Text } from "@liquidify/react"
import { NavigationSplitView } from "@liquidify/react/navigation-split-view"
import "@liquidify/react/styles.css"
import "./preview.css"

const collections = [
  {
    name: "Coast",
    walks: [
      {
        name: "Harbor loop",
        note: "Follow the quay east. The lighthouse marks the turn back to the station.",
      },
      {
        name: "Dune trail",
        note: "Take the boardwalk to the dune overlook. Return along the marked path.",
      },
    ],
  },
  {
    name: "Woodland",
    walks: [
      {
        name: "Cedar grove",
        note: "Cross the footbridge and follow the cedar-lined path to the clearing.",
      },
      {
        name: "Creek trail",
        note: "Follow the creek upstream to the old stone bridge.",
      },
    ],
  },
]

export default function App() {
  const [collection, setCollection] = useState(collections[0]!)
  const [walk, setWalk] = useState(collection.walks[0]!)
  return (
    <div className="split-example-viewport" data-doc-example="navigation-split-view">
      <NavigationSplitView
        title="Route notes"
        sidebarProps={{ "aria-label": "Walk collections" }}
        sidebarToggleLabels={{
          show: "Show collections",
          hide: "Hide collections",
        }}
        contentColumnLabel="Walks in the selected collection"
        skipLinkLabel="Skip to route notes"
        backLabel="Back"
        defaultPreferredCompactColumn="content"
        sidebarWidth="compact"
        contentWidth="compact"
        topBar={null}
        bottomBar={null}
        sidebar={(layout) => (
          <div className="split-column">
            <Heading as="h2" variant="subsection" tabIndex={-1}>
              Collections
            </Heading>
            {collections.map((item) => (
              <Button
                key={item.name}
                aria-label={item.name}
                aria-pressed={collection === item}
                leadingIcon={
                  collection === item ? <Icon name="checkmark" /> : undefined
                }
                variant={collection === item ? "glassProminent" : "glass"}
                onClick={() => {
                  if (collection !== item) {
                    setCollection(item)
                    setWalk(item.walks[0]!)
                  }
                  layout.setPreferredCompactColumn("content")
                }}
              >
                {item.name}
              </Button>
            ))}
          </div>
        )}
        content={(layout) => (
          <div className="split-column">
            <Heading as="h2" variant="subsection" tabIndex={-1}>
              {collection.name} walks
            </Heading>
            {collection.walks.map((item) => (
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
          <Text as="p" variant="footnote">
            Route notes
          </Text>
          <Heading as="h1" tabIndex={-1}>
            {walk.name}
          </Heading>
          <Text as="p">{walk.note}</Text>
        </div>
      </NavigationSplitView>
    </div>
  )
}
