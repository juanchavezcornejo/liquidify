import { Text } from "@liquidify/react/text"
import { useState } from "react"
import { Button, NavigationSplitView, AppBar } from "@liquidify/react"
import "@liquidify/tokens/variables.css"
import "@liquidify/glass/glass.css"
import "@liquidify/react/styles.css"
import "./layout.css"

export default function Ownership() {
  const [minimized, setMinimized] = useState(true)
  return (
    <div data-doc-example className="minimizable-example">
      <div className="minimizable-layout">
        <NavigationSplitView skipLinkLabel={"Skip to content"} backLabel={"Back"} compactSidebarLabel={"Navigation"} compactSidebarCloseLabel={"Close navigation"} sidebarToggleLabels={{show:"Show sidebar",hide:"Hide sidebar"}} compactNavigation={{label:"Navigation",expandLabel:"Expand navigation"}}
          topBar={null}
          bottomBar={{
            state: minimized ? "minimized" : "expanded",
            onStateChange: (state) => setMinimized(state === "minimized"),
            center: (
              <AppBar.MinimizableRegion
                expandLabel="Restore bar controls"
                items={[{ id: "share", content: <Button aria-label="Share document">Share</Button> }]}
              />
            ),
            end: (
              <AppBar.MinimizableRegion
                mode="independent"
                expandLabel="Restore independent controls"
                items={[{ id: "help", content: <Button aria-label="Open help">Help</Button> }]}
              />
            ),
          }}
        >
          <Button aria-label="Minimize the bar" onClick={() => setMinimized(true)}>
            Minimize bar
          </Button>
          <Text as="p">The center region follows the bar. Help keeps its independent expanded state.</Text>
        </NavigationSplitView>
      </div>
    </div>
  )
}
