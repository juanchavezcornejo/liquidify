import { Button } from "@liquidify/react/button"
import "@liquidify/react/styles.css"

export function SaveAction() {
  return (
    <Button aria-label="Save changes" variant="borderedProminent" tint="indigo" onClick={() => undefined}>
      Save changes
    </Button>
  )
}
