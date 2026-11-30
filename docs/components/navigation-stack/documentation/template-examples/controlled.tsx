import { useState } from "react"
import { NavigationStack } from "@liquidify/react/navigation-stack"
import { Button } from "@liquidify/react/button"
import { Text } from "@liquidify/react/text"
import "@liquidify/react/styles.css"
import "./layout.css"

type Destination = { id: string; title: string }
const chapter: Destination = { id: "chapter", title: "Chapter" }
const notes: Destination = { id: "notes", title: "Notes" }

export default function ControlledPath() {
  const [path, setPath] = useState<readonly Destination[]>([])
  const [accept, setAccept] = useState(true)
  const [request, setRequest] = useState("No request yet")
  return <div data-doc-example="navigation-stack">
    <div className="navigation-example-actions">
      <Button aria-label="Restore chapter and notes" onClick={() => setPath([chapter, notes])}>Restore chapter and notes</Button>
      <Button aria-label={accept ? "Reject next requests" : "Accept requests"} onClick={() => setAccept((value) => !value)}>{accept ? "Reject next requests" : "Accept requests"}</Button>
      <Button aria-label="Reset application path" onClick={() => setPath([])}>Reset application path</Button>
    </div>
    <Text as="p">Committed path: {path.length ? path.map((item) => item.title).join(" / ") : "Root"}. {request}</Text>
    <NavigationStack<Destination> backLabel={"Back"} className="navigation-example-stack" value={path}
      onChange={(next) => { setRequest(`Requested ${next.length} destinations`); if (accept) setPath(next) }}
      getDestinationKey={(item) => item.id}
      renderDestination={(item, navigation) => <>
        <Text as="h2" variant="title2" tabIndex={-1}>{item.title}</Text>
        <Text as="p">The application decides when a request becomes the visible path.</Text>
        <Button aria-label="Open another Notes occurrence" onClick={() => navigation.push(notes)}>Open another Notes occurrence</Button>
      </>}>
      {(navigation) => <><Text as="h2" variant="title2" tabIndex={-1}>Application root</Text><Button aria-label="Request chapter" onClick={() => navigation.push(chapter)}>Request chapter</Button></>}
    </NavigationStack>
  </div>
}
