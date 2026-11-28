import { NavigationStack, type NavigationStackController } from "@liquidify/react/navigation-stack"
import { Button } from "@liquidify/react/button"
import { Text } from "@liquidify/react/text"
import "@liquidify/react/styles.css"
import "./layout.css"

function NotesStack() {
  return <NavigationStack<string> className="navigation-example-inner" backLabel="Back to note list"
    getDestinationKey={String} renderDestination={(value) => <>
      <Text as="h3" variant="title3" tabIndex={-1}>{value}</Text>
      <label className="navigation-example-field">Note draft<input defaultValue="" /></label>
    </>}>
    {(navigation) => <><Text as="h3" variant="title3" tabIndex={-1}>Note list</Text><Button aria-label="Edit a note" onClick={() => navigation.push("Note details")}>Edit a note</Button></>}
  </NavigationStack>
}

function Chapter({ navigation }: { navigation: NavigationStackController<string> }) {
  return <><NotesStack /><Text as="h2" variant="title2" tabIndex={-1}>Chapter editor</Text>
    <Button aria-label="Replace this chapter" onClick={() => navigation.replace("Replacement chapter")}>Replace this chapter</Button>
  </>
}

export default function NestedEditing() {
  return <div data-doc-example="navigation-stack">
    <NavigationStack<string> className="navigation-example-stack" backLabel="Back to library" getDestinationKey={String}
      renderDestination={(_, navigation) => <Chapter navigation={navigation} />}>
      {(navigation) => <><Text as="h2" variant="title2" tabIndex={-1}>Library draft</Text>
        <label className="navigation-example-field">Library draft<input defaultValue="Keep this root draft" /></label>
        <Button aria-label="Open chapter editor" onClick={() => navigation.push("Chapter")}>Open chapter editor</Button>
      </>}
    </NavigationStack>
  </div>
}
