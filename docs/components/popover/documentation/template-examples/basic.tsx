import { useId } from "react"
import { Button } from "@liquidify/react/button"
import { Popover } from "@liquidify/react/popover"
import { Text } from "@liquidify/react/text"
import "@liquidify/tokens/variables.css"
import "@liquidify/glass/glass.css"
import "@liquidify/react/styles.css"
import "./layout.css"

export default function Example() {
  const titleId = useId()
  return (
    <div className="popover-stage" data-doc-example="popover" data-preview="overlay">
      <Text as="p">Audio guide · Track 04</Text>
      <Popover
        aria-labelledby={titleId}
        align="start"
        trigger={<Button aria-label="Show details" variant="bordered">Show details</Button>}
      >
        <div className="popover-body">
          <Text as="h3" variant="headline" id={titleId}>Recording details</Text>
          <Text as="p">Recorded at the east pier at dawn. Duration: 2 minutes.</Text>
        </div>
      </Popover>
    </div>
  )
}
