import { useId, useState } from "react"
import { Button, Sheet, Text } from "@liquidify/react"
import "@liquidify/react/styles.css"
import "./layout.css"

const percent = new Intl.NumberFormat("en", { style: "percent" })

export default function TicketDetails() {
  const titleId = useId()
  const [open, setOpen] = useState(false)

  return (
    <div className="sheet-example" data-doc-example="sheet" data-preview="overlay">
      <Text as="p" variant="headline">Museum pass</Text>
      <Button aria-label="Show details" variant="plain" onClick={() => setOpen(true)}>
        Show details
      </Button>
      <Sheet
        open={open}
        onOpenChange={setOpen}
        aria-labelledby={titleId}
        detents={["medium", { fraction: 0.75 }, "large"]}
        resizeLabel="Resize details"
        getResizeValueText={vh => `Sheet height is ${percent.format(vh / 100)} of the viewport.`}
      >
        <div className="sheet-detail">
          <Text as="h2" variant="title3" id={titleId}>Item details</Text>
          <Text as="p">Museum pass for two. Collect your tickets at the north entrance.</Text>
          <Text as="p">Bring your booking reference and arrive before the last entry at 4 pm.</Text>
          <Button aria-label="Close details" variant="plain" onClick={() => setOpen(false)}>
            Close
          </Button>
        </div>
      </Sheet>
    </div>
  )
}
