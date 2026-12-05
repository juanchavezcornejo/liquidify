import { Text } from "@liquidify/react/text"
import { useId, useState } from "react"
import { Button } from "@liquidify/react/button"
import "@liquidify/react/styles.css"
import "./tasks.css"

export default function ReadingNotes() {
  const summaryId = useId()
  const notesId = useId()
  const [notes, setNotes] = useState(false)

  return (
    <section data-doc-example className="button-task" aria-label="Reading notes">
      <div className="button-task-actions">
        <Button as="a" href={`#${summaryId}`} variant="bordered" aria-label="Read summary">
          Read summary
        </Button>
        <Button asChild disabled={!notes} variant="bordered" aria-label="Read notes">
          <a href={`#${notesId}`}>Read notes</a>
        </Button>
        <Button variant="plain" aria-label="Add note" disabled={notes} onClick={() => setNotes(true)}>
          Add note
        </Button>
      </div>
      <section id={summaryId} tabIndex={-1} aria-label="Summary">
        <Text as="strong" variant="inherit" color="inherit" weight="bold">Summary</Text>
        <Text as="p">Two sketches follow the tide at the harbor mouth.</Text>
      </section>
      <section id={notesId} tabIndex={-1} aria-label="Notes">
        <Text as="strong" variant="inherit" color="inherit" weight="bold">Notes</Text>
        <Text as="p" role="status">{notes ? "Compare the waterline in the second sketch." : "Add a note to enable the notes link."}</Text>
      </section>
    </section>
  )
}
