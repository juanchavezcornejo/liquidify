import { Text } from "@liquidify/react/text"
import { useState } from "react"
import { ActionSheet } from "@liquidify/react/action-sheet"
import { Button } from "@liquidify/react/button"
import "@liquidify/react/styles.css"

export default function Recording() {
  const [take, setTake] = useState(1)
  const [lastResult, setLastResult] = useState("")
  function finish(result: "saved" | "discarded") {
    setLastResult(`Take ${take} ${result} in this session.`)
    setTake((number) => number + 1)
  }

  return (
    <div data-doc-example data-preview="overlay">
      <Text as="p" role="status">{lastResult} Editing take {take}.</Text>
      <ActionSheet
        aria-label={`Finish take ${take}`}
        trigger={<Button aria-label="Finish recording">Finish recording</Button>}
        title={`Finish take ${take}?`}
        titleVisibility="visible"
        actions={[
          { id: "discard", role: "destructive", label: "Discard recording", onClick: () => finish("discarded") },
          { id: "save", label: "Save recording", onClick: () => finish("saved") },
          { id: "resume", role: "cancel", label: "Keep editing" },
        ]}
      />
    </div>
  )
}
