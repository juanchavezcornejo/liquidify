import { AppBar, Button } from "@liquidify/react"
export default function Example() {
  return <AppBar placement="top" slots={{
    start: <AppBar.MinimizableRegion mode="independent" expandLabel="Expand navigation" items={[{id:"home",content:<Button aria-label="Home">Home</Button>}]} />,
    end: <AppBar.ExpandableRegion label="More" actionLabels={{expand:"Show more actions",close:"Hide more actions"}} items={[{id:"share",content:<Button aria-label="Share">Share</Button>}]} />,
  }} />
}
