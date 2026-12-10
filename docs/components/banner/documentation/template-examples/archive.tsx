import { Text } from "@liquidify/react/text"
import { useRef, useState } from "react"
import { Banner } from "@liquidify/react/banner"
import { Button } from "@liquidify/react/button"
import "@liquidify/react/styles.css"
import "./layout.css"

export default function ArchiveNotes() {
  const [archived, setArchived] = useState(false)
  const [open, setOpen] = useState(false)
  const [showLocation, setShowLocation] = useState(false)
  const fileButton = useRef<HTMLButtonElement>(null)
  const fileAction = archived ? "Restore field notes" : "Archive field notes"

  function moveNotes() {
    setArchived(!archived)
    setOpen(!archived)
    setShowLocation(false)
  }

  function changeNotice(next: boolean) {
    setOpen(next)
    if (!next) fileButton.current?.focus()
  }

  return (
    <div className="map-notice-example" data-doc-example>
      <Text as="p">Field notes · {archived ? "Archived" : "Current files"}</Text>
      <Button ref={fileButton} aria-label={fileAction} onClick={moveNotes}>{fileAction}</Button>
      <Banner
        open={open}
        onOpenChange={changeNotice}
        title="Field notes archived"
        status="success"
        message={showLocation ? "Find it in Library under Archived files." : "You can restore this file at any time."}
        dismissLabel="Dismiss archive notice"
        actions={[
          {
            id: "location",
            label: showLocation ? "Hide location" : "Show location",
            onClick: () => setShowLocation(!showLocation),
          },
          { id: "undo", label: "Undo archive", closesOnClick: true, onClick: () => setArchived(false) },
        ]}
      />
    </div>
  )
}
